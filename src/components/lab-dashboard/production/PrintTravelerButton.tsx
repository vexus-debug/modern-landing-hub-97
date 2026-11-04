import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { stageLabel, getStage } from "@/lib/ld-production";

// Code 39 patterns (n = narrow, w = wide), bars/spaces alternate starting with a bar.
const C39: Record<string, string> = {
  "0": "nnnwwnwnn", "1": "wnnwnnnnw", "2": "nnwwnnnnw", "3": "wnwwnnnnn", "4": "nnnwwnnnw", "5": "wnnwwnnnn",
  "6": "nnwwwnnnn", "7": "nnnwnnwnw", "8": "wnnwnnwnn", "9": "nnwwnnwnn", A: "wnnnnwnnw", B: "nnwnnwnnw",
  C: "wnwnnwnnn", D: "nnnnwwnnw", E: "wnnnwwnnn", F: "nnwnwwnnn", G: "nnnnnwwnw", H: "wnnnnwwnn",
  I: "nnwnnwwnn", J: "nnnnwwwnn", K: "wnnnnnnww", L: "nnwnnnnww", M: "wnwnnnnwn", N: "nnnnwnnww",
  O: "wnnnwnnwn", P: "nnwnwnnwn", Q: "nnnnnnwww", R: "wnnnnnwwn", S: "nnwnnnwwn", T: "nnnnwnwwn",
  U: "wwnnnnnnw", V: "nwwnnnnnw", W: "wwwnnnnnn", X: "nwnnwnnnw", Y: "wwnnwnnnn", Z: "nwwnwnnnn",
  "-": "nwnnnnwnw", ".": "wwnnnnwnn", " ": "nwwnnnwnn", "*": "nwnnwnwnn",
};

export function code39Svg(text: string, h = 60): string {
  const s = `*${text.toUpperCase().replace(/[^0-9A-Z\-. ]/g, "-")}*`;
  let x = 0; const rects: string[] = [];
  for (const ch of s) {
    const p = C39[ch] ?? C39["-"];
    [...p].forEach((b, i) => { const wd = b === "w" ? 3 : 1; if (i % 2 === 0) rects.push(`<rect x="${x}" y="0" width="${wd}" height="${h}"/>`); x += wd; });
    x += 1;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${x * 2}" height="${h}" viewBox="0 0 ${x} ${h}" preserveAspectRatio="none">${rects.join("")}</svg>`;
}

const esc = (v: unknown) => String(v ?? "").replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]!));

export function PrintTravelerButton({ c, size = "sm" }: { c: any; size?: "sm" | "default" }) {
  const print = () => {
    const teeth = (c.teeth ?? []).map((t: any) => `${t.tooth} (${t.role})`).join(", ") || c.tooth_number || "—";
    const sm = c.shade_map ?? {};
    const w = window.open("", "_blank", "width=480,height=640"); if (!w) return;
    w.document.write(`<!doctype html><html><head><title>Traveler ${esc(c.case_number)}</title>
<style>body{font:13px system-ui,sans-serif;margin:16px}h1{font-size:20px;margin:0}table{width:100%;border-collapse:collapse;margin-top:8px}td{border:1px solid #000;padding:4px 6px;vertical-align:top}td:first-child{width:35%;font-weight:600}.rush{border:2px solid #000;padding:2px 6px;font-weight:700}</style></head><body>
<h1>${esc(c.case_number)} ${c.is_urgent ? '<span class="rush">RUSH</span>' : ""}</h1>
<div style="margin:8px 0">${code39Svg(c.case_number || "")}</div>
<table>
<tr><td>Clinic</td><td>${esc(c.client?.clinic_name)}</td></tr>
<tr><td>Doctor</td><td>${esc(c.doctor_name || c.client?.doctor_name)}</td></tr>
<tr><td>Patient</td><td>${esc(c.patient_name || "Confidential")}</td></tr>
<tr><td>Work</td><td>${esc(c.work_type_name)}</td></tr>
<tr><td>Material</td><td>${esc(c.material)}</td></tr>
<tr><td>Teeth</td><td>${esc(teeth)}</td></tr>
<tr><td>Shade</td><td>${esc(c.shade)} ${sm.cervical || sm.body || sm.incisal ? `· C ${esc(sm.cervical)} / B ${esc(sm.body)} / I ${esc(sm.incisal)}` : ""} ${sm.stump ? `· Stump ${esc(sm.stump)}` : ""}</td></tr>
<tr><td>Received</td><td>${esc(c.received_date)}</td></tr>
<tr><td>Due</td><td>${esc(c.due_date)}</td></tr>
<tr><td>Stage</td><td>${esc(stageLabel(getStage(c)))}</td></tr>
<tr><td>Technician</td><td>${esc(c.technician?.full_name)}</td></tr>
<tr><td>Instructions</td><td>${esc(c.instructions)}</td></tr>
</table><script>window.onload=()=>{window.print()}</script></body></html>`);
    w.document.close();
  };
  return <Button variant="outline" size={size} onClick={print}><Printer className="h-4 w-4 mr-1" />Traveler slip</Button>;
}
