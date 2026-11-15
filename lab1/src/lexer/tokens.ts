export enum TokenKind {
  Number = "number",
  Identifier = "identifier",
  Function = "function",
  Operator = "operator",
  LeftParen = "lparen",
  RightParen = "rparen",
  Comma = "comma",
  InvalidNumber = "invalidNumber",
  InvalidIdentifier = "invalidIdentifier",
  Unknown = "unknown",
  End = "end",
}

export enum Operator {
  Plus = "+",
  Minus = "-",
  Multiply = "*",
  Divide = "/",
}

export enum Punctuation {
  LeftParen = "(",
  RightParen = ")",
  Comma = ",",
  Dot = ".",
}

export interface Diagnostic {
  readonly position: number;
  readonly length: number;
  readonly message: string;
}

export interface Token {
  readonly kind: TokenKind;
  readonly text: string;
  readonly position: number;
  readonly value?: number;
  readonly call?: boolean;
  readonly issue?: Diagnostic;
}

export const tokenLabels: Record<TokenKind, string> = {
  [TokenKind.Number]: "NUM",
  [TokenKind.Identifier]: "VAR",
  [TokenKind.Function]: "FN",
  [TokenKind.Operator]: "OP",
  [TokenKind.LeftParen]: "LP",
  [TokenKind.RightParen]: "RP",
  [TokenKind.Comma]: "SEP",
  [TokenKind.InvalidNumber]: "BAD_NUM",
  [TokenKind.InvalidIdentifier]: "BAD_ID",
  [TokenKind.Unknown]: "UNKNOWN",
  [TokenKind.End]: "END",
};
