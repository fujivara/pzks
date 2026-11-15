import { Operator, TokenKind, type Token } from "../../../lab1/src/lexer/tokens.ts";
import { NodeKind, type Ast, type Span } from "./ast.ts";

const additive: ReadonlySet<string> = new Set([Operator.Plus, Operator.Minus]);
const multiplicative: ReadonlySet<string> = new Set([Operator.Multiply, Operator.Divide]);

const spanOf = (from: Span, to: Span): Span => ({ start: from.start, end: to.end });

const tokenSpan = (token: Token): Span => ({ start: token.position, end: token.position + token.text.length });

export const parse = (tokens: readonly Token[]): Ast => {
  let index = 0;

  const peek = () => tokens[index]!;
  const next = () => tokens[index++]!;
  const isOperator = (set: ReadonlySet<string>) => peek().kind === TokenKind.Operator && set.has(peek().text);

  const sum = (): Ast => {
    let left = isOperator(additive) ? unary() : product();
    while (isOperator(additive)) {
      const operator = next().text as Operator;
      const right = product();
      left = { kind: NodeKind.Binary, operator, left, right, span: spanOf(left.span, right.span), grouped: false };
    }
    return left;
  };

  const unary = (): Ast => {
    const sign = next();
    const operand = product();
    return {
      kind: NodeKind.Unary,
      operator: sign.text as Operator,
      operand,
      span: spanOf(tokenSpan(sign), operand.span),
      grouped: false,
    };
  };

  const product = (): Ast => {
    let left = primary();
    while (isOperator(multiplicative)) {
      const operator = next().text as Operator;
      const right = primary();
      left = { kind: NodeKind.Binary, operator, left, right, span: spanOf(left.span, right.span), grouped: false };
    }
    return left;
  };

  const call = (name: Token): Ast => {
    next();
    const args: Ast[] = [];
    while (peek().kind !== TokenKind.RightParen) {
      args.push(sum());
      if (peek().kind === TokenKind.Comma) {
        next();
      }
    }
    const close = next();
    return {
      kind: NodeKind.Call,
      name: name.text,
      args,
      span: spanOf(tokenSpan(name), tokenSpan(close)),
      grouped: false,
    };
  };

  const group = (open: Token): Ast => {
    const inner = sum();
    const close = next();
    return { ...inner, span: spanOf(tokenSpan(open), tokenSpan(close)), grouped: true };
  };

  const primary = (): Ast => {
    const token = next();
    switch (token.kind) {
      case TokenKind.Number:
        return { kind: NodeKind.Number, value: token.value!, text: token.text, span: tokenSpan(token), grouped: false };
      case TokenKind.Identifier:
        return { kind: NodeKind.Variable, name: token.text, span: tokenSpan(token), grouped: false };
      case TokenKind.Function:
        return call(token);
      case TokenKind.LeftParen:
        return group(token);
      default:
        throw new Error(`Unexpected token ${token.text} at ${token.position}`);
    }
  };

  return sum();
};
