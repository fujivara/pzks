export interface Sample {
  readonly code: string;
  readonly expression: string;
}

export const lab5Samples: readonly Sample[] = [
  { code: "1", expression: "a+b+c*d+d/e-g*h+i/j" },
  { code: "2", expression: "a+b+c+d+e+f+g+h" },
  { code: "3", expression: "a/b/c/d/e/f/g/h" },
  { code: "4", expression: "a*2 + b/(b-a) - 1/x4/x3" },
  { code: "5", expression: "a+b+c+d+e+f+g+h+i+j+k+l+m*n+o+p+q+a+a+t+u+v+w+x+y+z" },
  { code: "6", expression: "a*(b-4) - 2*b*c - c*d - a*c*d/e/f/g - g-h-i-j" },
  { code: "7", expression: "sin(a*b+c-d) + max(x, y/z, 2*3) - rand()" },
];
