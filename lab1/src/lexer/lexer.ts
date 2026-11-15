import { Messages } from "../messages.ts";
import { identifierLiteral, numberLiteral } from "./literals.ts";
import { TokenKind, type Token } from "./tokens.ts";

interface LexRule {
  readonly pattern: RegExp;
  readonly build: (text: string, position: number, source: string) => Token | null;
}

const opensCall = (source: string, from: number): boolean => /^[ \t]*\(/.test(source.slice(from));

const withCallFlag = (token: Token, source: string): Token =>
  token.kind === TokenKind.InvalidIdentifier && opensCall(source, token.position + token.text.length)
    ? { ...token, call: true }
    : token;

const simple =
  (kind: TokenKind) =>
  (text: string, position: number): Token => ({ kind, text, position });

const rules: readonly LexRule[] = [
  { pattern: /[ \t\r\n]+/y, build: () => null },
  {
    pattern: /(?:\d|\.\d)[\w.]*/y,
    build: (text, position, source) => withCallFlag(numberLiteral(text, position), source),
  },
  {
    pattern: /[A-Za-z_][\w.]*/y,
    build: (text, position, source) => identifierLiteral(text, position, opensCall(source, position + text.length)),
  },
  { pattern: /[+\-*/]/y, build: simple(TokenKind.Operator) },
  { pattern: /\(/y, build: simple(TokenKind.LeftParen) },
  { pattern: /\)/y, build: simple(TokenKind.RightParen) },
  { pattern: /,/y, build: simple(TokenKind.Comma) },
  {
    pattern: /\.+/y,
    build: (text, position) => ({
      kind: TokenKind.Unknown,
      text,
      position,
      issue: { position, length: text.length, message: Messages.strayDot(text) },
    }),
  },
  { pattern: /[^\w\s.+\-*/(),]+/y, build: simple(TokenKind.Unknown) },
];

const matchAt = (source: string, position: number) =>
  rules
    .map((rule) => {
      rule.pattern.lastIndex = position;
      const match = rule.pattern.exec(source);
      return match ? { rule, text: match[0] } : null;
    })
    .find((candidate) => candidate !== null);

export const tokenize = (source: string): Token[] => {
  const tokens: Token[] = [];
  let position = 0;
  while (position < source.length) {
    const found = matchAt(source, position);
    if (!found) {
      throw new Error(`Lexer cannot match at ${position}`);
    }
    const token = found.rule.build(found.text, position, source);
    if (token) {
      tokens.push(token);
    }
    position += found.text.length;
  }
  tokens.push({ kind: TokenKind.End, text: "", position: source.length });
  return tokens;
};
