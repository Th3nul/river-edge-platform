// Decorative line drawing for the disconnected workspace.
export function RiverScene() {
  return (
    <svg aria-hidden viewBox="0 0 320 164" className="mb-6 w-60 max-w-full text-active sm:w-72" fill="none">
      <circle cx="160" cy="83" r="74" fill="var(--color-soft)" />
      <circle cx="195" cy="54" r="16" fill="#efd5a6" />
      <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path opacity=".42" d="M37 103Q68 73 97 91Q123 66 156 88Q196 60 224 85Q253 67 282 104M53 105Q92 82 125 101M193 98Q235 76 266 105" />
        <path d="M24 110h104m67 0h102M53 116h95m32 0h76m-49 7h34m-158 0h49m-21 8h36m40 1h23m-70 8h42m-23 6h15" />
        <path fill="white" d="M116 110V87h85v23M106 88l28-28h50l28 28z" />
        <path fill="#bad5cb" d="M134 60h50l28 28h-50z" />
        <path d="M119 85l15-15 15 15m-26 4v21m26-21v21m10-21v21m34-21v21m-28-12h28m-23 0v12m6-12v12m6-12v12m6-12v12m-78 0h95m-58-45 18 18m-9-18 18 18m-9-18 18 18m-9-18 18 18" />
        <path fill="currentColor" d="M130 110V94h10v16z" />
        <path d="M95 109Q97 70 79 47Q102 69 101 109M80 47Q55 30 41 56Q60 44 80 47ZM80 47Q60 14 45 31Q61 29 80 47ZM80 47Q74 20 96 16Q84 27 80 47ZM80 47Q100 19 119 41Q99 35 80 47ZM80 47Q107 40 112 65Q96 49 80 47ZM80 47Q55 41 57 74Q65 54 80 47Z" fill="#d0e4dc" />
        <path d="M56 109q-5-13 10-8-1-12 12-5 10-10 15 13m113 0q0-12 12-8 6-17 17-6 12-7 14 7 14-5 14 7M140 38q5-1 8 4 2-6 8-7m-38 16q3-2 6 1 2-4 5-4m93 7q4 0 6 4 2-5 8-5" />
      </g>
    </svg>
  );
}
