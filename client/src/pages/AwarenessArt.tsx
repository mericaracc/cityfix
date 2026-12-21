function Street({ clear }: { clear: boolean }) {
  return <>
    <rect width="240" height="240" fill="#b2e3dc"/>
    <path fill="#f6ebd0" d="M0 0h240v124H0z"/>
    <path fill="#29485a" d="M0 126h240v114H0z"/>
    <path fill="#fff9e5" d="M73 144h94v14H73zm0 27h94v14H73zm0 27h94v14H73zm0 27h94v14H73z"/>
    <path fill="#d5bea1" d="M56 123l32-44h64l32 44z"/>
    <path fill="#f9b93e" d="M87 80h66v43H87z"/>
    <path stroke="#b67423" strokeWidth="4" strokeDasharray="3 7" d="M92 89h60M92 101h60M92 113h60"/>
    <g fill="#458e7b"><circle cx="12" cy="15" r="45"/><circle cx="226" cy="41" r="33"/></g>
    <g fill="#77b79a"><circle cx="9" cy="6" r="36"/><circle cx="220" cy="30" r="26"/></g>
    {clear ? <path d="M120 31v164m-19-20 19 20 19-20" stroke="#006557" strokeWidth="9" strokeDasharray="15 5" fill="none"/> :
      <g transform="translate(34 111)">
        <rect y="8" width="172" height="70" rx="22" fill="#102936" opacity=".4"/>
        <rect width="172" height="70" rx="22" fill="#ec694f"/>
        <path fill="#213b53" d="M28 11h106l12 15v20l-12 14H28L17 46V25z"/>
        <rect x="43" y="8" width="74" height="54" rx="10" fill="#ff916d"/>
        <path stroke="#ffeaaa" strokeWidth="7" d="M161 12v12m0 22v12"/>
      </g>}
    <circle cx="185" cy="47" r="21" fill={clear ? '#006557' : '#b93234'}/>
    <path d={clear ? 'M175 47l7 7 13-15' : 'M177 39l16 16m0-16-16 16'} stroke="white" strokeWidth="5" fill="none" strokeLinecap="round"/>
  </>
}

export default function AwarenessArt({ index, label }: { index: number; label: string }) {
  if (index > 2) return <Scene index={index} label={label} />
  return <svg viewBox="0 0 480 240" role="img" aria-label={label}>
    {index === 0 ? <>
      <Street clear={false}/><g transform="translate(240)"><Street clear /></g>
      <path stroke="white" strokeWidth="5" d="M240 0v240"/>
    </> : index === 1 ? <>
      <rect width="480" height="240" fill="#a7c7cd"/>
      <path stroke="#799da8" strokeWidth="3" d="M0 65h480M0 155h480M65 0L0 240M410 0l70 240"/>
      <path d="M188 0h98l107 240H75z" fill="#ffc447"/>
      {[0,1,2,3,4].map(i => <path key={i} d={`M${200+i*19} 0L${112+i*61} 240`} stroke="#cc811a" strokeWidth="10" strokeDasharray="60 14" strokeLinecap="round"/>)}
      <path d="M406 -10L247 176" stroke="#203950" strokeWidth="13" strokeLinecap="round"/>
      <path d="M400 0L250 172" stroke="white" strokeWidth="8"/>
      <path d="M288 128l-38 44" stroke="#e34837" strokeWidth="9"/>
      <circle cx="247" cy="176" r="10" fill="#18364d"/>
    </> : <>
      <rect width="480" height="240" fill="#e5d9fe"/>
      <circle cx="240" cy="190" r="165" fill="#c5adf2"/>
      <path d="M36 240q4-97 98-97t103 97" fill="#08786e"/>
      <path d="M254 240q14-96 99-96t97 96" fill="#ee6946"/>
      <circle cx="144" cy="110" r="46" fill="#a5593c"/>
      <path d="M100 144q-33-94 39-92 40-1 50 38l-56-5-11 59z" fill="#20354d"/>
      <circle cx="339" cy="110" r="46" fill="#f6b97f"/>
      <path d="M293 94q-5-46 49-45 69 3 58 109h-44l1-64-23-17z" fill="#493458"/>
      <g fill="#112e43"><circle cx="170" cy="106" r="4"/><circle cx="313" cy="106" r="4"/></g>
      <path d="M160 126q8 9 19 1m126 0q9 9 17-1" stroke="#572c33" strokeWidth="3" fill="none"/>
      <path d="M215 14h52q25 0 25 25t-25 25h-34l-24 16 4-16q-24-1-24-25t26-25" fill="#fff"/>
      {[222,241,260].map(x => <circle key={x} cx={x} cy="39" r="5" fill="#493458"/>)}
    </>}
  </svg>
}


function Trees() {
  return <g>
    {[30, 186, 262, 440].map((x,i) => <g key={x} transform={`translate(${x} ${i%2*20})`}>
      <path d="M0 56v92" stroke="#784839" strokeWidth="10"/>
      <circle cy="65" r="48" fill="#247861"/><circle cx="-10" cy="50" r="32" fill="#55ae78"/>
    </g>)}
  </g>
}

function Pin() {
  return <g transform="translate(240 82)">
    <path d="M0 71Q-46 15-46 0a46 46 0 1 1 92 0Q46 16 0 71" fill="#d34237"/>
    <circle r="18" fill="#fff2da"/>
  </g>
}

function Comparison({ index, clear }: { index: number; clear: boolean }) {
  return <g transform={clear ? 'translate(240)' : undefined}>
    {index === 3 && <>
      <rect x="73" y="51" width="94" height="122" rx="13" fill="#146953"/>
      <path d="M63 66h114M90 45h60" stroke="#113e43" strokeWidth="15" strokeLinecap="round"/>
      <path d="M99 95v49m21-49v49m21-49v49" stroke="#62c599" strokeWidth="7" strokeLinecap="round"/>
      {!clear && <path d="M35 139l30 6-9 13q61 62-15 57-62-2 1-59z" fill="#30455c"/>}
    </>}
    {index === 8 && <>
      <path d="M0 157q61-37 120 0t120 0v86H0" fill="#268aa6"/>
      <path d="M0 194q61-37 120 0t120 0" stroke="#9dedef" strokeWidth="6" fill="none"/>
      {!clear && <g transform="rotate(24 80 134)">
        <rect x="34" y="110" width="72" height="33" rx="9" fill="#da5738"/>
        <path d="M104 119h18v14h-18" fill="#233457"/>
        <path d="M59 110v33" stroke="white" strokeWidth="20"/>
      </g>}
    </>}
    {index === 10 && <>
      <path d="M78 55h84l70 185H8z" fill="#466983"/>
      <path d="M120 209V90m-19 20 19-23 19 23" stroke="#ffdc6d" strokeWidth="9" fill="none"/>
      {!clear && <path d="M15 192q0-55 54-45 26-89 87-27 63-14 69 72" fill="white" stroke="#b1deed" strokeWidth="4"/>}
    </>}
    {index === 11 && <g transform={clear ? 'translate(0 -40)' : 'translate(0 39)'}>
      <path d="M52 80v92m135-92v92" stroke="#264756" strokeWidth="10"/>
      <path d="M35 96h170M35 119h170M23 147h194" stroke="#b85b33" strokeWidth="17" strokeLinecap="round"/>
    </g>}
    <circle cx="196" cy="36" r="21" fill={clear ? '#006557' : '#b93234'}/>
    <path d={clear ? 'M185 36l8 8 14-16' : 'M188 28l16 16m0-16-16 16'} fill="none" stroke="white" strokeWidth="5" strokeLinecap="round"/>
  </g>
}

function Scene({ index, label }: { index: number; label: string }) {
  return <svg viewBox="0 0 480 240" role="img" aria-label={label}>
    <rect width="480" height="240" fill={index === 6 ? '#283356' : index === 10 ? '#a7d6ec' : '#a5dcd6'}/>
    <circle cx="82" cy="55" r="30" fill="#ffe29a"/>
    {index === 7 || index === 8 ? <>
      <rect y="119" width="480" height="121" fill="#9acc80"/>
      <Trees/>
    </> : <>
      <path d="M0 116V65h80v36h55V32h57v41h90V15h62v58h58V42h78v100H0" fill="#466681" opacity=".45"/>
      <rect y="109" width="480" height="131" fill="#f6e0b9"/>
      {[3,11].includes(index) ? <>
        <rect y="143" width="480" height="97" fill="#bfd4db"/>
        <path d="M0 193h480M120 143v97m240 0v-97" stroke="#7596a0" strokeWidth="3"/>
      </> : <>
        <rect y="148" width="480" height="92" fill="#354e66"/>
        <path d="M0 196h480" stroke="white" strokeDasharray="46 40" strokeWidth="7"/>
      </>}
    </>}
    {[3,8,10,11].includes(index) && <>
      <Comparison index={index} clear={false}/><Comparison index={index} clear/>
      <path d="M240 0v240" stroke="white" strokeWidth="4"/>
    </>}
    {index === 4 && <>
      <path d="M146 179l56-26 68 7 82 25-54 26-99-3-66-12z" fill="#142736" stroke="#698293" strokeWidth="6"/>
      <Pin/>
    </>}
    {index === 7 && <>
      <path d="M208 141h66l133 99H70z" fill="#f4cd9f"/>
      <Pin/>
    </>}
    {index === 6 && <>
      <path d="M342 41l-96 168h208L380 41" fill="#ffe991" opacity=".65"/>
      {[95,312].map(x => <path key={x} d={`M${x} 160V53q0-32 48-15`} stroke="#112638" strokeWidth="10" fill="none"/>)}
      <path d="M130 41h27" stroke="#142736" strokeWidth="15" strokeLinecap="round"/>
      <path d="M347 41h27" stroke="#fff5a1" strokeWidth="15" strokeLinecap="round"/>
    </>}
    {(index === 5 || index === 9) && <>
      {index === 5 && <path d="M240 150v90" stroke="#faf6e6" strokeWidth="180" strokeDasharray="16 13"/>}
      <ellipse cx="219" cy="157" rx="144" ry="28" fill="#56b3db" opacity=".9"/>
      <path d="M138 150h52m45 15h48m9-16h34" stroke="#d8f5ff" strokeWidth="5" strokeLinecap="round"/>
      {Array.from({length: 15}, (_,i) => <path key={i} transform={`translate(${16+i*31} ${12+i*47%95})`}
        d={index === 5 ? 'M-8 0H8M0-8V8m-6-14 12 12m-12 0 12-12' : 'M0 0l-7 15'} stroke="white" strokeWidth="3" strokeLinecap="round"/>)}
    </>}
  </svg>
}
