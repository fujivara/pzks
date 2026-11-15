export interface Sample {
  readonly code: string;
  readonly expression: string;
}

export const lab4Samples: readonly Sample[] = [
  { code: "A1", expression: "a*b+a*c+b*c" },
  { code: "A2", expression: "a*(b-2)+c*(b-2)" },
  { code: "A3", expression: "a*b-2*a+b*c-c*2" },
  { code: "A4", expression: "a/b-c/b+2/b" },
  { code: "A5", expression: "a/(b-1)-c/(b-1)+2/(b-1)-t" },
  { code: "A6", expression: "a-b*k+b*t-f*f*5.9+f*q+g*f*5.9-g*q-f/(d+q-w)-g/(d+q-w)" },
  {
    code: "A7",
    expression:
      "a-b*k+b*t-b*f*f*5.9+b*f*q+b*g*f*5.9-b*g*q-b*w/p+b*y*m/p-b*y/p-x*x/(d+q-w)+3*x/(d+q-w)+3*x/(d+q-w)+3*3/(d+q-w)",
  },
];
