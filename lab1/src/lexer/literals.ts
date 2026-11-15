import { Messages } from "../messages.ts";
import { Punctuation, TokenKind, type Diagnostic, type Token } from "./tokens.ts";

interface RadixFormat {
  readonly prefix: RegExp;
  readonly digits: RegExp;
  readonly radix: number;
  readonly name: string;
}

const radixFormats: readonly RadixFormat[] = [
  { prefix: /^0[xX]/, digits: /[0-9a-fA-F]/, radix: 16, name: "шістнадцятковій" },
  { prefix: /^0[bB]/, digits: /[01]/, radix: 2, name: "двійковій" },
];

const prefixLength = 2;
const decimalPattern = /^(\d+\.?\d*|\.\d+)$/;
const letterPattern = /[A-Za-z_]/;

const issueAt = (position: number, length: number, message: string): Diagnostic => ({ position, length, message });

const invalid = (kind: TokenKind, text: string, position: number, issue: Diagnostic): Token => ({
  kind,
  text,
  position,
  issue,
});

const radixLiteral = (text: string, position: number, format: RadixFormat): Token => {
  const body = text.slice(prefixLength);
  const badIndex = [...body].findIndex((char) => !format.digits.test(char));
  if (body.length === 0) {
    return invalid(
      TokenKind.InvalidNumber,
      text,
      position,
      issueAt(position, text.length, Messages.emptyRadixLiteral(format.name, text)),
    );
  }
  if (badIndex >= 0) {
    return invalid(
      TokenKind.InvalidNumber,
      text,
      position,
      issueAt(position + prefixLength + badIndex, 1, Messages.invalidRadixDigit(format.name, body[badIndex]!, text)),
    );
  }
  return { kind: TokenKind.Number, text, position, value: Number.parseInt(body, format.radix) };
};

const decimalLiteral = (text: string, position: number): Token => {
  const letterIndex = [...text].findIndex((char) => letterPattern.test(char));
  const firstDot = text.indexOf(Punctuation.Dot);
  const secondDot = text.indexOf(Punctuation.Dot, firstDot + 1);

  if (letterIndex >= 0 && firstDot < 0) {
    return invalid(
      TokenKind.InvalidIdentifier,
      text,
      position,
      issueAt(position, text.length, Messages.identifierStartsWithDigit(text)),
    );
  }
  if (letterIndex >= 0 && (secondDot < 0 || letterIndex < secondDot)) {
    return invalid(
      TokenKind.InvalidNumber,
      text,
      position,
      issueAt(position + letterIndex, 1, Messages.invalidNumberSymbol(text[letterIndex]!, text)),
    );
  }
  if (secondDot >= 0) {
    return invalid(
      TokenKind.InvalidNumber,
      text,
      position,
      issueAt(position + secondDot, 1, Messages.extraDecimalPoint(text)),
    );
  }
  return decimalPattern.test(text)
    ? { kind: TokenKind.Number, text, position, value: Number.parseFloat(text) }
    : invalid(TokenKind.InvalidNumber, text, position, issueAt(position, text.length, Messages.invalidNumber(text)));
};

export const numberLiteral = (text: string, position: number): Token => {
  const format = radixFormats.find((candidate) => candidate.prefix.test(text));
  return format ? radixLiteral(text, position, format) : decimalLiteral(text, position);
};

export const identifierLiteral = (text: string, position: number, isCall: boolean): Token => {
  const dotIndex = text.indexOf(Punctuation.Dot);
  if (dotIndex >= 0) {
    return {
      ...invalid(
        TokenKind.InvalidIdentifier,
        text,
        position,
        issueAt(position + dotIndex, 1, Messages.dotInIdentifier(text)),
      ),
      call: isCall,
    };
  }
  return { kind: isCall ? TokenKind.Function : TokenKind.Identifier, text, position };
};
