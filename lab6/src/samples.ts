export interface Sample {
  readonly code: string;
  readonly expression: string;
}

export const mainExpression = "a-b*k+b*t-f*f*5.9+f*q+g*f*5.9-g*q-f/(d+q-w)-g/(d+q-w)";

export const lab6Samples: readonly Sample[] = [
  { code: "РГР", expression: mainExpression },
  { code: "А3", expression: "a*b-2*a+b*c-c*2" },
  { code: "K2", expression: "A - B*c - L*k*2 + D*t/d*y - H + Q*3 - J*(w-1)/r + P" },
];
