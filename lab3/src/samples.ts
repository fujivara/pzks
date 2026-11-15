export interface Sample {
  readonly code: string;
  readonly expression: string;
}

export const lab3Samples: readonly Sample[] = [
  { code: "Г1", expression: "a+b*c+d" },
  { code: "K1", expression: "a-b*c+k" },
  { code: "K2", expression: "A - B*c - L*k*2 + D*t/d*y - H + Q*3 - J*(w-1)/r + P" },
  { code: "K3", expression: "A-B*c-J*(d*t*j-u*t+c*r-1+w-k/q+m*(n-k*s+z*(y+u*p-y/r-5)+x+t/2))/r+P" },
  { code: "K4", expression: "a + b*c + d + e*f*g + h*i + j*(k + L + m*(n-p*q+r) - s*t)" },
  {
    code: "K5",
    expression:
      "exp(sin(a+b/2-pi)+a*cos(a*pi+b*pi/3-w+k*t)-5+log(2.72)/T-1)+2048+a+b*c+log(t-1)-2*log(Q)-8*d/dt*exp(t/2+H)-sin(a)/cos(a)",
  },
];
