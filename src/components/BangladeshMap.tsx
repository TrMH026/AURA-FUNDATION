import React from 'react';
import { MapPin } from 'lucide-react';
import { resolveDistrictCoordinates, type DistrictProjectSummary } from '../shared/auraLogic';
import type { Language } from '../shared/types';

interface BangladeshMapProps {
  districts: DistrictProjectSummary[];
  selectedDistrict: string | null;
  onSelectDistrict: (district: string | null) => void;
  lang: Language;
}

const DIVISION_LABELS: Array<{ name: string; nameBn: string; x: number; y: number }> = [
  { name: 'Rangpur', nameBn: 'রংপুর', x: 118, y: 74 },
  { name: 'Rajshahi', nameBn: 'রাজশাহী', x: 98, y: 196 },
  { name: 'Mymensingh', nameBn: 'ময়মনসিংহ', x: 198, y: 142 },
  { name: 'Sylhet', nameBn: 'সিলেট', x: 318, y: 146 },
  { name: 'Dhaka', nameBn: 'ঢাকা', x: 198, y: 242 },
  { name: 'Khulna', nameBn: 'খুলনা', x: 128, y: 344 },
  { name: 'Barishal', nameBn: 'বরিশাল', x: 204, y: 364 },
  { name: 'Chattogram', nameBn: 'চট্টগ্রাম', x: 320, y: 356 },
];

export function BangladeshMap({
  districts,
  selectedDistrict,
  onSelectDistrict,
  lang,
}: BangladeshMapProps) {
  return (
    <div className="bg-white border border-[#DCE8E2] rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#007F78]">
          <MapPin className="w-4 h-4" aria-hidden="true" />
          <span>
            {lang === 'bn'
              ? 'বাংলাদেশ সক্রিয় প্রকল্প মানচিত্র'
              : 'Interactive Bangladesh Operations Map'}
          </span>
        </div>
        <span className="text-[11px] text-[#536765]">
          {lang === 'bn'
            ? 'ব্যক্তিগত ঠিকানা গোপন রাখা হয়'
            : 'District-level only · Beneficiary addresses protected'}
        </span>
      </div>

      <div className="relative bg-[#F4F9F6] border border-[#DCE8E2] rounded-lg p-3 overflow-hidden">
        <svg
          viewBox="0 0 400 500"
          role="img"
          aria-label={
            lang === 'bn'
              ? 'বাংলাদেশের প্রকল্প জেলা মানচিত্র'
              : 'Map of AURA Foundation operational districts across Bangladesh'
          }
          className="w-full max-w-[340px] mx-auto h-auto block"
        >
          {/* Stylized silhouette of Bangladesh divided into 8 regional zones */}
          <path
            d="M112,26 L168,38 L195,85 L235,120 L292,126 L360,148 L352,206 L310,224 L292,265 L324,296 L372,332 L364,405 L348,472 L322,474 L305,405 L278,365 L242,395 L205,425 L162,415 L112,422 L84,395 L98,340 L82,285 L52,235 L68,175 L58,125 L88,68 Z"
            fill="#FFFFFF"
            stroke="#007F78"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Bay of Bengal shoreline context */}
          <path
            d="M84,432 Q195,455 318,448"
            fill="none"
            stroke="#DCE8E2"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          <text
            x="195"
            y="475"
            textAnchor="middle"
            className="fill-[#536765] text-[10px] font-mono uppercase tracking-widest"
          >
            {lang === 'bn' ? 'বঙ্গোপসাগর' : 'Bay of Bengal'}
          </text>

          {/* Subtle river / division separators */}
          <path
            d="M150,70 C165,155 182,225 215,360"
            fill="none"
            stroke="#DCE8E2"
            strokeWidth="1.5"
          />
          <path
            d="M88,215 C165,245 235,230 330,190"
            fill="none"
            stroke="#DCE8E2"
            strokeWidth="1.2"
          />

          {/* Division reference labels */}
          {DIVISION_LABELS.map((div) => (
            <text
              key={div.name}
              x={div.x}
              y={div.y}
              textAnchor="middle"
              className="fill-[#536765]/75 text-[9px] font-sans pointer-events-none select-none"
            >
              {lang === 'bn' ? div.nameBn : div.name}
            </text>
          ))}

          {/* Dynamic interactive project district markers */}
          {districts.map((d) => {
            const coords = resolveDistrictCoordinates(d.district);
            const isSelected = selectedDistrict === d.district;
            return (
              <g
                key={d.district}
                role="button"
                tabIndex={0}
                aria-label={`${d.district}: ${d.projectCount} verified project(s)`}
                aria-pressed={isSelected}
                onClick={() => onSelectDistrict(isSelected ? null : d.district)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectDistrict(isSelected ? null : d.district);
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                {isSelected && (
                  <circle cx={coords.x} cy={coords.y} r="18" fill="#42B86B" fillOpacity="0.24" />
                )}
                <circle
                  cx={coords.x}
                  cy={coords.y}
                  r={isSelected ? 9 : 7}
                  fill={isSelected ? '#007F78' : '#42B86B'}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                <text
                  x={coords.x}
                  y={coords.y - 12}
                  textAnchor="middle"
                  className={`text-[10px] font-semibold ${
                    isSelected ? 'fill-[#153B3A]' : 'fill-[#153B3A]'
                  }`}
                >
                  {d.district} ({d.projectCount})
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
