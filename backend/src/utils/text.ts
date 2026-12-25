// ["Aarav"] -> "Aarav"
// ["Aarav", "Diya"] -> "Aarav and Diya"
// ["Aarav", "Diya", "Riya"] -> "Aarav, Diya and Riya"
export function joinNames(names: string[]) {
  if (names.length <= 1) return names[0] ?? "";
  return names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
}
