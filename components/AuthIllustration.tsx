import { FileText, Landmark, PackageCheck, ReceiptText } from "lucide-react";
import styles from "./AuthShell.module.css";

const nodes = [
  { Icon: FileText, label: "Order", x: 148, y: 72 },
  { Icon: PackageCheck, label: "Dispatch", x: 90, y: 253 },
  { Icon: ReceiptText, label: "Invoice", x: 492, y: 72 },
  { Icon: Landmark, label: "Payment", x: 550, y: 253 },
];

// Each slab shares the same rounded isometric outline and extruded front edge.
const face =
  "M205 177 Q189 168 205 159 L304 105 Q320 96 336 105 L435 159 Q451 168 435 177 L336 231 Q320 240 304 231 Z";
const edge =
  "M197 168 Q197 173 205 177 L304 231 Q320 240 336 231 L435 177 Q443 173 443 168 V182 Q443 187 435 191 L336 245 Q320 254 304 245 L205 191 Q197 187 197 182 Z";

export default function AuthIllustration() {
  return (
    <svg aria-hidden className={styles.diagram} viewBox="0 0 640 390" fill="none">
      <defs>
        <linearGradient id="glass" x2=".88" y2="1">
          <stop stopColor="#d1fae5" />
          <stop offset=".32" stopColor="#53e1b4" />
          <stop offset=".72" stopColor="#0cb48a" />
          <stop offset="1" stopColor="#047857" />
        </linearGradient>
        <linearGradient id="rim">
          <stop stopColor="#2dd4bf" />
          <stop offset=".46" stopColor="#0b926d" />
          <stop offset=".5" stopColor="#68ffd0" />
          <stop offset=".56" stopColor="#087259" />
          <stop offset="1" stopColor="#0d493e" />
        </linearGradient>
        <radialGradient id="halo">
          <stop stopColor="#34f3b3" stopOpacity=".42" />
          <stop offset="1" stopColor="#10b981" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="320" cy="236" rx="272" ry="154" fill="url(#halo)" />
      {[0, 1, 2].map((i) => (
        <ellipse
          key={i}
          cx="320"
          cy="233"
          rx={170 + i * 46}
          ry={88 + i * 28}
          stroke="#78ffd5"
          strokeOpacity={0.23 - i * 0.07}
        />
      ))}
      {nodes.map(({ Icon, label, x, y }) => {
        const track = `M${x} ${y} Q${x < 320 ? 198 : 442} ${y < 150 ? 88 : 190} 320 206`;
        return (
          <g key={label}>
            <path d={track} stroke="#76ffd2" strokeOpacity=".36" />
            <path
              className={styles.flow}
              d={track}
              stroke="#a7f3d0"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="3 38"
            />
            <g transform={`translate(${x} ${y})`}>
              <rect
                x="-28"
                y="-28"
                width="56"
                height="56"
                rx="17"
                fill="#134c42"
                stroke="#86efca"
                strokeOpacity=".55"
              />
              <Icon x="-13" y="-13" size={26} color="#bbf7df" strokeWidth={1.65} />
              <text y="50" textAnchor="middle" fill="#d1fae5" fontSize="14" fontWeight="500">
                {label}
              </text>
            </g>
          </g>
        );
      })}
      {[84, 42, 0].map((offset) => (
        <g key={offset} transform={`translate(0 ${offset})`}>
          <g className={offset === 0 ? styles.float : undefined}>
            <path d={edge} fill="url(#rim)" stroke="#99f6df" strokeOpacity=".55" />
            <path
              d={face}
              fill={offset ? "#09614f" : "url(#glass)"}
              stroke="#cbffed"
              strokeWidth="1.5"
              strokeOpacity={offset ? 0.65 : 1}
            />
            {offset ? (
              <path d={face} transform="translate(48 25) scale(.85)" stroke="#5fffc9" strokeDasharray="3 5" />
            ) : (
              <path
                d="M253 172h29l19-34 31 61 19-39 12 12h24"
                stroke="white"
                strokeWidth="9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </g>
        </g>
      ))}
    </svg>
  );
}
