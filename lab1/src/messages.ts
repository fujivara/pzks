const quote = (text: string) => `'${text}'`;

export const Messages = {
  emptyRadixLiteral: (formName: string, text: string) => `Порожня константа у ${formName} формі ${quote(text)}`,
  invalidRadixDigit: (formName: string, digit: string, text: string) =>
    `Недопустима цифра ${quote(digit)} у ${formName} константі ${quote(text)}`,
  identifierStartsWithDigit: (text: string) =>
    `Некоректний ідентифікатор ${quote(text)}: ім'я не може починатися з цифри`,
  invalidNumberSymbol: (symbol: string, text: string) => `Недопустимий символ ${quote(symbol)} у числі ${quote(text)}`,
  extraDecimalPoint: (text: string) => `Зайва десяткова крапка в числі ${quote(text)}`,
  invalidNumber: (text: string) => `Некоректне число ${quote(text)}`,
  dotInIdentifier: (text: string) => `Некоректний ідентифікатор ${quote(text)}: крапка в імені`,
  strayDot: (text: string) => `Неочікувана крапка ${quote(text)} поза числом`,

  invalidStart: (operator: string) => `Некоректний початок виразу: оператор ${operator}`,
  emptyExpression: () => "Порожній вираз",
  operatorAfterOperator: (operator: string, previous: string) =>
    `Неочікуваний оператор ${operator} після оператора ${previous}`,
  closeAfterOperator: (previous: string) => `Закриваюча дужка після оператора ${previous}, очікувався операнд`,
  commaAfterOperator: (previous: string) => `Роздільник ',' після оператора ${previous}, очікувався операнд`,
  endAfterOperator: (previous: string) => `Неочікуваний кінець виразу після оператора ${previous}`,
  operatorAfterOpen: (operator: string) => `Неочікуваний оператор ${operator} після відкриваючої дужки`,
  emptyBrackets: () => "Порожні дужки '()'",
  commaAfterOpen: () => "Роздільник ',' одразу після відкриваючої дужки, очікувався операнд",
  endAfterOpen: () => "Неочікуваний кінець виразу після відкриваючої дужки",
  operatorAtArgumentStart: (operator: string) => `Неочікуваний оператор ${operator} на початку аргументу функції`,
  missingArgumentBeforeComma: () => "Пропущено аргумент функції перед ','",
  endInsideCall: () => "Неочікуваний кінець виразу всередині виклику функції",
  missingArgumentBeforeClose: () => "Пропущено аргумент функції, знайдено ')'",
  missingOperandBeforeClose: () => "Пропущено операнд після ',', знайдено ')'",
  endAfterComma: () => "Неочікуваний кінець виразу після ','",
  missingOperator: (previous: string, next: string) => `Пропущено оператор між ${previous} та ${next}`,
  numberAsFunction: (number: string) => `Число ${number} не може бути ім'ям функції, пропущено оператор перед '('`,

  unknownOperator: (text: string) => `Невідомий оператор ${quote(text)}`,
  unknownSymbol: (text: string) => `Невідомий символ ${quote(text)}`,
  extraClosingBracket: () => "Зайва закриваюча дужка ')' без парної відкриваючої",
  commaOutsideCall: () => "Роздільник ',' поза списком аргументів функції",
  unclosedBracket: () => "Відкриваюча дужка '(' не має парної закриваючої",
  endOfExpression: () => "кінець виразу",
  validExpression: () => "Вираз коректний, помилок не знайдено",
  errorsFound: (count: number) => `Знайдено помилок: ${count}`,
} as const;
