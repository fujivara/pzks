export enum SampleGroupKind {
  Required = "required",
  Brackets = "brackets",
  Evaluation = "evaluation",
  Simplification = "simplification",
  Extra = "extra",
}

export interface Sample {
  readonly code: string;
  readonly expression: string;
  readonly note: string;
}

export interface SampleGroup {
  readonly kind: SampleGroupKind;
  readonly title: string;
  readonly samples: readonly Sample[];
}

export const lab2Samples: readonly SampleGroup[] = [
  {
    kind: SampleGroupKind.Required,
    title: "Зелені тести (обов'язкові)",
    samples: [
      { code: "М1", expression: "a+b+c+d+e+f+g+h", note: "паралельність додавання" },
      { code: "М2", expression: "a-b-c-d-e-f-g-h", note: "розпаралелювання віднімання" },
      { code: "М3", expression: "a/b/c/d/e/f/g/h", note: "розпаралелювання ділення" },
      { code: "М4", expression: "a*(b-4) - 2*b*c - c*d - a*c*d/e/f/g - g-h-i-j", note: "пріоритетність операцій" },
    ],
  },
  {
    kind: SampleGroupKind.Brackets,
    title: "Жовті тести (дужки)",
    samples: [
      { code: "P1", expression: "a+(b+c+d+(e+f)+g)+h", note: "розкриття дужок з плюсом" },
      { code: "P2", expression: "a-((b-c-d)-(e-f)-g)-h", note: "розкриття дужок з мінусом" },
    ],
  },
  {
    kind: SampleGroupKind.Evaluation,
    title: "Сині тести (обчислення констант)",
    samples: [
      { code: "E1", expression: "5040/8/7/6/5/4/3/2", note: "= 0.125" },
      { code: "E2", expression: "10-9-8-7-6-5-4-3-2-1", note: "= -35" },
      { code: "E3", expression: "64-(32-16)-8-(4-2-1)", note: "= 39" },
    ],
  },
  {
    kind: SampleGroupKind.Simplification,
    title: "Червоні тести (спрощення)",
    samples: [
      { code: "S1", expression: "-(-i)/1.0 + 0 - 0*k*h + 2 - 4.8/2 + 1*e/2", note: "спрощення виразу" },
      { code: "S2", expression: "a*2/0 + b/(b+b*0-1*b) - 1/(c*2*4.76*(1-2+1))", note: "ділення на 0" },
    ],
  },
  {
    kind: SampleGroupKind.Extra,
    title: "Додаткові приклади",
    samples: [
      { code: "X1", expression: "a+b*c + k - x - d - e - f/g/h/q", note: "приклад з пам'ятки" },
      { code: "X2", expression: "a+b+0 + 1*c + d/1 + e*0 + 1+2+3+4", note: "оптимізації з повідомлення викладача" },
      { code: "X3", expression: "sin(a*b+c-d) + max(x, y/z, 2*3) - rand()", note: "функції" },
      { code: "X4", expression: "a*(b+c-1)*d - (x-y)*(x+y)/(k-1)", note: "дужки, які не розкриваються" },
    ],
  },
];
