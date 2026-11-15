import { TokenKind, type Token } from "../lexer/tokens.ts";
import { Messages } from "../messages.ts";

export enum State {
  Start = "start",
  AfterOpen = "afterOpen",
  AfterFunctionName = "afterFunctionName",
  AfterFunctionOpen = "afterFunctionOpen",
  AfterComma = "afterComma",
  AfterUnary = "afterUnary",
  AfterOperator = "afterOperator",
  AfterOperand = "afterOperand",
}

export enum InputClass {
  Operand = "operand",
  Function = "function",
  Sign = "sign",
  Product = "product",
  LeftParen = "lparen",
  RightParen = "rparen",
  Comma = "comma",
  End = "end",
  Unknown = "unknown",
}

export type TableInput = Exclude<InputClass, InputClass.Unknown>;

export enum BracketAction {
  Open = "open",
  OpenCall = "openCall",
  Close = "close",
}

export interface StepContext {
  readonly token: Token;
  readonly previous: Token | undefined;
  readonly insideCall: boolean;
}

export interface Transition {
  readonly to: State;
  readonly action?: BracketAction;
  readonly error?: (context: StepContext) => string;
}

type Row = Partial<Record<TableInput, Transition>>;

export type TransitionTable = Record<State, Row>;

const quoted = (token: Token | undefined) =>
  token && token.kind !== TokenKind.End ? `'${token.text}'` : Messages.endOfExpression();

const isGluedNumber = (previous: Token | undefined, token: Token) =>
  previous?.kind === TokenKind.Number && previous.position + previous.text.length === token.position;

const operandStart: Row = {
  [InputClass.Operand]: { to: State.AfterOperand },
  [InputClass.Function]: { to: State.AfterFunctionName },
  [InputClass.LeftParen]: { to: State.AfterOpen, action: BracketAction.Open },
};

const subexpressionStart = (state: State, misplacedProduct: (operator: string) => string): Row => ({
  ...operandStart,
  [InputClass.Sign]: { to: State.AfterUnary },
  [InputClass.Product]: { to: state, error: ({ token }) => misplacedProduct(quoted(token)) },
});

const afterAnyOperator = (state: State.AfterUnary | State.AfterOperator): Row => ({
  ...operandStart,
  [InputClass.Sign]: {
    to: state,
    error: ({ token, previous }) => Messages.operatorAfterOperator(quoted(token), quoted(previous)),
  },
  [InputClass.Product]: {
    to: state,
    error: ({ token, previous }) => Messages.operatorAfterOperator(quoted(token), quoted(previous)),
  },
  [InputClass.RightParen]: {
    to: State.AfterOperand,
    action: BracketAction.Close,
    error: ({ previous }) => Messages.closeAfterOperator(quoted(previous)),
  },
  [InputClass.Comma]: { to: State.AfterComma, error: ({ previous }) => Messages.commaAfterOperator(quoted(previous)) },
  [InputClass.End]: { to: state, error: ({ previous }) => Messages.endAfterOperator(quoted(previous)) },
});

export const transitions: TransitionTable = {
  [State.Start]: {
    ...subexpressionStart(State.Start, Messages.invalidStart),
    [InputClass.End]: { to: State.Start, error: Messages.emptyExpression },
  },
  [State.AfterOpen]: {
    ...subexpressionStart(State.AfterOpen, Messages.operatorAfterOpen),
    [InputClass.RightParen]: { to: State.AfterOperand, action: BracketAction.Close, error: Messages.emptyBrackets },
    [InputClass.Comma]: { to: State.AfterComma, error: Messages.commaAfterOpen },
    [InputClass.End]: { to: State.AfterOpen, error: Messages.endAfterOpen },
  },
  [State.AfterFunctionName]: {
    [InputClass.LeftParen]: { to: State.AfterFunctionOpen, action: BracketAction.OpenCall },
  },
  [State.AfterFunctionOpen]: {
    ...subexpressionStart(State.AfterFunctionOpen, Messages.operatorAtArgumentStart),
    [InputClass.RightParen]: { to: State.AfterOperand, action: BracketAction.Close },
    [InputClass.Comma]: { to: State.AfterComma, error: Messages.missingArgumentBeforeComma },
    [InputClass.End]: { to: State.AfterFunctionOpen, error: Messages.endInsideCall },
  },
  [State.AfterComma]: {
    ...subexpressionStart(State.AfterComma, Messages.operatorAtArgumentStart),
    [InputClass.RightParen]: {
      to: State.AfterOperand,
      action: BracketAction.Close,
      error: ({ insideCall }) =>
        insideCall ? Messages.missingArgumentBeforeClose() : Messages.missingOperandBeforeClose(),
    },
    [InputClass.Comma]: { to: State.AfterComma, error: Messages.missingArgumentBeforeComma },
    [InputClass.End]: { to: State.AfterComma, error: Messages.endAfterComma },
  },
  [State.AfterUnary]: afterAnyOperator(State.AfterUnary),
  [State.AfterOperator]: afterAnyOperator(State.AfterOperator),
  [State.AfterOperand]: {
    [InputClass.Operand]: {
      to: State.AfterOperand,
      error: ({ token, previous }) => Messages.missingOperator(quoted(previous), quoted(token)),
    },
    [InputClass.Function]: {
      to: State.AfterFunctionName,
      error: ({ token, previous }) => Messages.missingOperator(quoted(previous), quoted(token)),
    },
    [InputClass.LeftParen]: {
      to: State.AfterOpen,
      action: BracketAction.Open,
      error: ({ token, previous }) =>
        isGluedNumber(previous, token)
          ? Messages.numberAsFunction(quoted(previous))
          : Messages.missingOperator(quoted(previous), quoted(token)),
    },
    [InputClass.Sign]: { to: State.AfterOperator },
    [InputClass.Product]: { to: State.AfterOperator },
    [InputClass.RightParen]: { to: State.AfterOperand, action: BracketAction.Close },
    [InputClass.Comma]: { to: State.AfterComma },
    [InputClass.End]: { to: State.AfterOperand },
  },
};

export const acceptingStates: ReadonlySet<State> = new Set([State.AfterOperand]);
