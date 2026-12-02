import { parse } from "cookie";

function parsePermission(value) {
  if (!value) return null
  try {
    const permission = JSON.parse(value)
    if (typeof permission?.isAdmin !== "boolean" || typeof permission?.email !== "string") return null
    return permission
  } catch {
    return null
  }
}

export default function handler(req, res) {
  const cookies = parse(req.headers.cookie || "");
  const permission = parsePermission(cookies.permission_sudo);

  res.status(200).json({ permission });
}
