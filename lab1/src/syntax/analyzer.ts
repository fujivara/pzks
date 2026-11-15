import { tokenize } from "../lexer/lexer.ts";
import { Operator, TokenKind, type Diagnostic, type Token } from "../lexer/tokens.ts";
import { Messages } from "../messages.ts";
import { acceptingStates, BracketAction, InputClass, State, transitions, type Transition } from "./automaton.ts";

export interface AnalysisResult {
  readonly source: string;
  readonly tokens: readonly Token[];
  readonly diagnostics: readonly Diagnostic[];
  readonly valid: boolean;
  readonly trace: readonly State[];
}

interface OpenBracket {
  readonly position: number;
  readonly call: boolean;
}

const signs: ReadonlySet<string> = new Set([Operator.Plus, Operator.Minus]);

const inputByKind: Record<TokenKind, (token: Token) => InputClass> = {
  [TokenKind.Number]: () => InputClass.Operand,
  [TokenKind.Identifier]: () => InputClass.Operand,
  [TokenKind.InvalidNumber]: () => InputClass.Operand,
  [TokenKind.InvalidIdentifier]: (token) => (token.call ? InputClass.Function : InputClass.Operand),
  [TokenKind.Function]: () => InputClass.Function,
  [TokenKind.Operator]: (token) => (signs.has(token.text) ? InputClass.Sign : InputClass.Product),
  [TokenKind.LeftParen]: () => InputClass.LeftParen,
  [TokenKind.RightParen]: () => InputClass.RightParen,
  [TokenKind.Comma]: () => InputClass.Comma,
  [TokenKind.End]: () => InputClass.End,
  [TokenKind.Unknown]: () => InputClass.Unknown,
};

export const classify = (token: Token): InputClass => inputByKind[token.kind](token);

const operandStarts: ReadonlySet<InputClass> = new Set([InputClass.Operand, InputClass.Function, InputClass.LeftParen]);

const startsOperand = (token: Token | undefined) => token !== undefined && operandStarts.has(classify(token));

const at = (token: Token, message: string, length = Math.max(token.text.length, 1)): Diagnostic => ({
  position: token.position,
  length,
  message,
});

const unclosed = (bracket: OpenBracket): Diagnostic => ({
  position: bracket.position,
  length: 1,
  message: Messages.unclosedBracket(),
});

export const analyze = (source: string): AnalysisResult => {
  const tokens = tokenize(source);
  const diagnostics: Diagnostic[] = [];
  const brackets: OpenBracket[] = [];
  const trace: State[] = [State.Start];
  let state = State.Start;
  let previous: Token | undefined;

  const report = (diagnostic: Diagnostic) => diagnostics.push(diagnostic);

  const moveTo = (next: State, token: Token) => {
    state = next;
    previous = token;
    trace.push(state);
  };

  const apply = (transition: Transition, token: Token) => {
    if (transition.error) {
      report(at(token, transition.error({ token, previous, insideCall: brackets.at(-1)?.call ?? false })));
    }
    if (transition.action === BracketAction.Open || transition.action === BracketAction.OpenCall) {
      brackets.push({ position: token.position, call: transition.action === BracketAction.OpenCall });
    }
    if (transition.action === BracketAction.Close) {
      brackets.pop();
    }
    moveTo(transition.to, token);
  };

  tokens.forEach((token, index) => {
    if (token.issue) {
      report(token.issue);
    }
    const input = classify(token);

    if (input === InputClass.Unknown) {
      if (token.issue) {
        return;
      }
      if (state === State.AfterOperand && startsOperand(tokens[index + 1])) {
        report(at(token, Messages.unknownOperator(token.text)));
        moveTo(State.AfterOperator, token);
        return;
      }
      report(at(token, Messages.unknownSymbol(token.text)));
      return;
    }

    if (input === InputClass.RightParen && brackets.length === 0) {
      report(at(token, Messages.extraClosingBracket()));
      return;
    }

    if (input === InputClass.Comma && !brackets.some((bracket) => bracket.call)) {
      report(at(token, Messages.commaOutsideCall()));
      if (state === State.AfterOperand) {
        moveTo(State.AfterComma, token);
      }
      return;
    }

    while (input === InputClass.Comma && !brackets.at(-1)?.call) {
      report(unclosed(brackets.pop()!));
    }

    const transition = transitions[state][input];
    if (!transition) {
      throw new Error(`No transition from ${state} by ${input}`);
    }
    apply(transition, token);
  });

  brackets.forEach((bracket) => report(unclosed(bracket)));

  const ordered = diagnostics
    .map((diagnostic, order) => ({ diagnostic, order }))
    .sort((left, right) => left.diagnostic.position - right.diagnostic.position || left.order - right.order)
    .map(({ diagnostic }) => diagnostic);

  return {
    source,
    tokens,
    diagnostics: ordered,
    valid: ordered.length === 0 && acceptingStates.has(state),
    trace,
  };
};
