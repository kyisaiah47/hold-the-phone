const drawings={
shoe:`<path fill="#729cff" d="M38 102L47 36Q49 22 61 31L75 44Q84 51 100 43L117 29Q125 23 134 34L181 81Q191 90 218 94Q247 96 249 123L244 140H42Z"/>
<path fill="#fff" d="M42 103Q107 119 244 111Q255 112 246 138Q245 147 218 149H54Q32 148 37 120Z"/>
<path d="M50 120Q175 138 242 124M54 57L50 89M168 108Q170 92 191 88"/>
<path stroke="#fff" stroke-width="11" d="M104 58L137 41M117 71L150 54M130 84L163 67M143 97L176 80"/>
<path stroke="#1649cf" stroke-width="5" d="M104 58L137 41L117 71L150 54L130 84L163 67L143 97L176 80"/>`,
glasses:`<path d="M30 74L101 26Q113 17 130 35M250 74L179 26Q167 17 150 35" stroke-width="10"/>
<path stroke-width="9" d="M116 84Q140 62 164 84"/>
<path fill="#e6f8ff" stroke-width="8" d="M34 68Q69 55 116 70Q128 76 114 111Q103 137 63 125Q38 120 34 68ZM246 68Q211 55 164 70Q152 76 166 111Q177 137 217 125Q242 120 246 68Z"/>
<path stroke="#fff" stroke-width="9" d="M57 98L76 79M188 103L211 80"/>
<rect x="23" y="60" width="21" height="24" rx="6" fill="#fff"/><path d="M29 72H38"/>`,
pack:`<path fill="#769eff" d="M0 56H48V114H0M280 56H232V114H280"/>
<path fill="#fff" d="M34 40H80V55Q108 37 128 54L124 68L86 70V79H126V91H86V100L124 102L128 116Q108 132 80 115V130H34Z"/>
<path fill="#5386f9" d="M157 42H245V128H157Z"/>
<path fill="#fff" d="M176 42V65H211V42M176 128V105H211V128M53 57H65V113H53ZM222 57H233V113H222Z"/>
<path stroke="#fff" d="M168 80H204M168 90H194"/>`
};
export function art(key,done=false){
const [x,y,rx,ry]={shoe:[140,66,58,42],glasses:[34,72,28,25],pack:[141,85,53,62]}[key];
return `<svg aria-hidden="true" viewBox="-12 0 304 170" fill="none" stroke="#14213d" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${drawings[key]}${done?'<circle cx="222" cy="112" r="36" fill="#1557ff" stroke="white"/><path d="M206 113l11 11 22-25" stroke="white" stroke-width="8"/>':`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" stroke="#ff5328" transform="rotate(-12 ${x} ${y})"/>`}</svg>`
}
