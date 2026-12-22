import s from "./auth.module.css";

export function Mountain() {
  return <svg className={s.mountain} viewBox="0 0 440 254" aria-hidden="true">
    <defs>
      <linearGradient id="ridge" x2="0" y2="1">
        <stop stopColor="#8851f9"/><stop offset=".56" stopColor="#b696fc"/><stop offset="1" stopColor="#e1d4ff" stopOpacity="0"/>
      </linearGradient>
      <linearGradient id="trail" x2=".1" y2="1">
        <stop stopColor="white" stopOpacity=".55"/><stop offset=".6" stopColor="white"/><stop offset="1" stopColor="white" stopOpacity="0"/>
      </linearGradient>
      <linearGradient id="flag" x2="1" y2=".3">
        <stop stopColor="#5f1ad8"/><stop offset=".6" stopColor="#a15afd"/><stop offset="1" stopColor="#7233f0"/>
      </linearGradient>
      <linearGradient id="sun" x2="0" y2="1">
        <stop stopColor="#fffdf6"/><stop offset="1" stopColor="#fff8ff" stopOpacity="0"/>
      </linearGradient>
    </defs>
    <circle cx="145" cy="100" r="61" fill="url(#sun)" opacity=".86"/>
    <path fill="#bda4ff" opacity=".26" d="M22 111q2-15 21-13 19-26 40 0 18-3 20 13Z"/>
    <path fill="#fff" opacity=".58" d="M317 119q6-17 24-15 17-33 44-2 19-2 24 17Z"/>
    <path fill="url(#ridge)" opacity=".68" d="M0 224Q62 202 112 156T227 184Q293 133 321 157T440 210V254H0Z"/>
    <path fill="url(#ridge)" d="M24 234Q96 202 139 151L208 78Q219 66 230 79L269 119 279 121 338 178Q374 206 433 227V254H24Z"/>
    <path fill="#cfbaff" opacity=".56" d="M218 73L293 196 278 151 335 177 279 121 269 119 230 79Z"/>
    <path fill="#ece4ff" opacity=".83" d="M171 117L208 78Q219 66 230 79L269 119 279 121 261 131 235 108 215 115 207 109 188 122 184 115Z"/>
    <path fill="url(#trail)" d="M223 135C162 155 286 154 194 174S71 218 169 254H325C248 222 71 219 201 184S183 157 223 135Z"/>
    <path stroke="#652bd7" strokeWidth="3" strokeLinecap="round" d="M219 74V14"/>
    <path className={s.flag} fill="url(#flag)" d="M220 16C241 9 250 24 271 21Q255 36 249 36L260 44Q243 36 220 42Z"/>
  </svg>;
}

export function Landscape() {
  return <svg className={s.waves} viewBox="0 0 1600 320" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="lavender" x2=".15" y2="1">
        <stop stopColor="#9360f6" stopOpacity=".58"/><stop offset="1" stopColor="#ebe2ff" stopOpacity=".2"/>
      </linearGradient>
    </defs>
    <path fill="url(#lavender)" opacity=".58" d="M0 57C315 95 454 311 962 227S1337-40 1600 34V320H0Z"/>
    <path fill="url(#lavender)" opacity=".69" d="M0 121C266 137 473 351 900 297S1408 20 1600 68V320H0Z"/>
    <path fill="#f9f6ff" opacity=".18" d="M0 250Q225 183 575 275T1193 262 1600 156V320H0Z"/>
  </svg>;
}
