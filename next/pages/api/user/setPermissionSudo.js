import { serialize } from "cookie";

export default function handler(req, res) {
  const permission = JSON.stringify({
    isAdmin: atob(req.query.p) === "true",
    email: atob(req.query.q)
  })

  res.setHeader("Set-Cookie", serialize("permission_sudo", permission, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
  }));

  res.status(200).json({ success: true });
}
