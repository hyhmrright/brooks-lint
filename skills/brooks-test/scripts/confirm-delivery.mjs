// The host captures successful source calculator results directly.
// Never accept a digest or score supplied in the reviewer's prose.
export function confirmDelivery(gate,markdown,checks) {
  const receipt=gate(markdown);
  if (!receipt.accepted) return receipt;
  const matched=checks.some(check=>check?.sha256===receipt.sha256 &&
    check.score===receipt.score && Array.isArray(check.issues) && check.issues.length===0);
  if (matched) return receipt;
  const {markdown:withheld,...audit}=receipt;
  return {...audit,accepted:false,issues:['rerun joint replay on the exact final Markdown']};
}
