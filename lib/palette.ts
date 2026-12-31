export const DOCTOR_PALETTES = [
  {
    bg: "bg-[#1f5a41]",
    text: "text-white",
    pillDot: "bg-[#1f5a41]",
    buttonBg: "bg-[#f7f2e7] text-[#20362b] hover:bg-white",
  },
  {
    bg: "bg-[#e9b949]",
    text: "text-[#33260a]",
    pillDot: "bg-[#e9b949]",
    buttonBg: "bg-[#f7f2e7] text-[#20362b] hover:bg-white",
  },
  {
    bg: "bg-[#d9643a]",
    text: "text-[#2a0d02]",
    pillDot: "bg-[#d9643a]",
    buttonBg: "bg-[#f7f2e7] text-[#20362b] hover:bg-white",
  },
] as const;

export function getDoctorPalette(index: number) {
  return DOCTOR_PALETTES[index % DOCTOR_PALETTES.length];
}
