// Нууц үгийн дүрэм — апп болон сервер хоёул үүнийг ашиглана.
// Урт нь чухал: том үсэг, тэмдэгт заавал шаардахгүй, харин амархан таагдахыг хориглоно.

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

const COMMON = new Set([
  "password", "password1", "passw0rd", "qwertyui", "qwerty123", "iloveyou",
  "11223344", "12341234", "11112222", "123123123", "abcd1234", "abc12345", "darkhan1", "hvrgelt1",
]);

/** Зөв бол null, буруу бол хэрэглэгчид харуулах тайлбар */
export function passwordProblem(password: string, phone = ""): string | null {
  if (password.length < PASSWORD_MIN) return `Нууц үг хамгийн багадаа ${PASSWORD_MIN} тэмдэгт байна`;
  if (password.length > PASSWORD_MAX) return "Нууц үг хэт урт байна";
  const p = password.toLowerCase();
  if (phone && p.replace(/\D/g, "").endsWith(phone) && p.replace(/[\d\s+-]/g, "") === "") return "Утасны дугаараа нууц үг болгож болохгүй";
  const same = /^(.)\1+$/.test(p);
  const run = "01234567890".includes(p) || "09876543210".includes(p) || "0123456789012345678".includes(p);
  if (same || run || COMMON.has(p)) return "Амархан таагдах нууц үг байна. Өөрийг сонгоно уу";
  return null;
}
