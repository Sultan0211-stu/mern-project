const bcrypt    = require("bcryptjs");
const jwt       = require("jsonwebtoken");
const crypto    = require("crypto");
const nodemailer = require("nodemailer");
const db        = require("../config/db");

const signToken = (id, email) =>
  jwt.sign({ id, email }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || "7d",
  });

// Build transporter lazily so a bad config doesn't crash startup
function getTransporter() {
  return nodemailer.createTransport({
    host:   process.env.EMAIL_HOST,
    port:   Number(process.env.EMAIL_PORT) || 587,
    secure: false,
    auth:   { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
    tls:    { rejectUnauthorized: false },
  });
}

const resetEmailHtml = (resetLink, name) => `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f6fb;font-family:'Segoe UI',Arial,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;padding:40px 0">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.10)">
        <tr><td style="background:linear-gradient(135deg,#4f46e5,#7c3aed);padding:40px;text-align:center">
          <div style="width:56px;height:56px;background:rgba(255,255,255,0.2);border-radius:16px;display:inline-flex;align-items:center;justify-content:center;margin-bottom:16px">
            <span style="color:#fff;font-weight:900;font-size:26px">M</span>
          </div>
          <h1 style="color:#fff;margin:0;font-size:24px;font-weight:800;letter-spacing:-0.5px">Reset Your Password</h1>
          <p style="color:rgba(255,255,255,0.75);margin:8px 0 0;font-size:14px">MERN Auth CRUD</p>
        </td></tr>
        <tr><td style="padding:40px">
          <p style="color:#111827;font-size:16px;margin:0 0 8px;font-weight:600">Hi ${name},</p>
          <p style="color:#6b7280;font-size:15px;line-height:1.7;margin:0 0 32px">
            We received a request to reset your password. Click the button below — this link expires in <strong style="color:#374151">1 hour</strong>.
          </p>
          <div style="text-align:center;margin-bottom:32px">
            <a href="${resetLink}"
               style="background:linear-gradient(135deg,#4f46e5,#7c3aed);color:#fff;text-decoration:none;
                      padding:16px 40px;border-radius:12px;font-weight:700;font-size:15px;
                      display:inline-block;letter-spacing:0.2px;box-shadow:0 4px 14px rgba(79,70,229,0.4)">
              Reset My Password →
            </a>
          </div>
          <div style="background:#f9fafb;border-radius:12px;padding:16px;margin-bottom:24px">
            <p style="color:#9ca3af;font-size:12px;margin:0 0 6px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px">Or copy this link</p>
            <a href="${resetLink}" style="color:#4f46e5;font-size:13px;word-break:break-all;text-decoration:none">${resetLink}</a>
          </div>
          <p style="color:#9ca3af;font-size:13px;line-height:1.6;margin:0">
            If you didn't request a password reset, you can safely ignore this email. Your password will remain unchanged.
          </p>
        </td></tr>
        <tr><td style="background:#f9fafb;padding:20px 40px;text-align:center;border-top:1px solid #e5e7eb">
          <p style="color:#9ca3af;font-size:12px;margin:0">© ${new Date().getFullYear()} MERN Auth CRUD · All rights reserved</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

// ── POST /api/auth/register ───────────────────────────────────────────────
exports.register = async (req, res, next) => {
  try {
    const { name, email, phone, password } = req.body;

    if (!name?.trim() || !email?.trim() || !password)
      return res.status(400).json({ success: false, message: "Name, email, and password are required." });
    if (password.length < 6)
      return res.status(400).json({ success: false, message: "Password must be at least 6 characters." });

    const [existing] = await db.query("SELECT id FROM users WHERE email = ?", [email.toLowerCase().trim()]);
    if (existing.length)
      return res.status(400).json({ success: false, message: "An account with this email already exists." });

    const hashed = await bcrypt.hash(password, 12);
    const [result] = await db.query(
      "INSERT INTO users (name, email, phone, password) VALUES (?, ?, ?, ?)",
      [name.trim(), email.toLowerCase().trim(), phone?.trim() || null, hashed]
    );

    const token = signToken(result.insertId, email.toLowerCase().trim());
    res.status(201).json({
      success: true,
      token,
      user: { id: result.insertId, name: name.trim(), email: email.toLowerCase().trim(), phone: phone?.trim() || null },
    });
  } catch (err) { next(err); }
};

// ── POST /api/auth/login ──────────────────────────────────────────────────
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email?.trim() || !password)
      return res.status(400).json({ success: false, message: "Email and password are required." });

    const [rows] = await db.query("SELECT * FROM users WHERE email = ?", [email.toLowerCase().trim()]);
    if (!rows.length)
      return res.status(401).json({ success: false, message: "Invalid email or password." });

    const user  = rows[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match)
      return res.status(401).json({ success: false, message: "Invalid email or password." });

    const token = signToken(user.id, user.email);
    res.status(200).json({
      success: true,
      token,
      user: { id: user.id, name: user.name, email: user.email, phone: user.phone },
    });
  } catch (err) { next(err); }
};

// ── POST /api/auth/forgot-password ────────────────────────────────────────
exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email?.trim())
      return res.status(400).json({ success: false, message: "Email is required." });

    const [rows] = await db.query(
      "SELECT id, name FROM users WHERE email = ?",
      [email.toLowerCase().trim()]
    );

    // Always respond the same way to prevent email enumeration
    const OK = { success: true, message: "If that email is registered, a reset link has been sent." };

    if (!rows.length) return res.status(200).json(OK);

    const resetToken = crypto.randomBytes(32).toString("hex");
    const expiry     = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await db.query(
      "UPDATE users SET reset_token = ?, reset_token_expiry = ? WHERE id = ?",
      [resetToken, expiry, rows[0].id]
    );

    const resetLink = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

    // Try to send email — if it fails, log the link so dev can still test
    try {
      await getTransporter().sendMail({
        from:    `"MERN Auth CRUD" <${process.env.EMAIL_USER}>`,
        to:      email.toLowerCase().trim(),
        subject: "Reset your password — MERN Auth CRUD",
        html:    resetEmailHtml(resetLink, rows[0].name),
      });
      console.log(`[EMAIL] Reset link sent to ${email}`);
    } catch (mailErr) {
      // Email failed (bad credentials, etc.) — print link to console for dev use
      console.error("[EMAIL] Failed to send email:", mailErr.message);
      console.log(`[DEV] Password reset link for ${email}:`);
      console.log(`[DEV] ${resetLink}`);
    }

    res.status(200).json(OK);
  } catch (err) { next(err); }
};

// ── POST /api/auth/reset-password/:token ─────────────────────────────────
exports.resetPassword = async (req, res, next) => {
  try {
    const { token }       = req.params;
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 6)
      return res.status(400).json({ success: false, message: "Password must be at least 6 characters." });

    const [rows] = await db.query(
      "SELECT id FROM users WHERE reset_token = ? AND reset_token_expiry > NOW()",
      [token]
    );
    if (!rows.length)
      return res.status(400).json({ success: false, message: "This reset link is invalid or has expired." });

    const hashed = await bcrypt.hash(newPassword, 12);
    await db.query(
      "UPDATE users SET password = ?, reset_token = NULL, reset_token_expiry = NULL WHERE id = ?",
      [hashed, rows[0].id]
    );

    res.status(200).json({ success: true, message: "Password reset successful. You can now log in." });
  } catch (err) { next(err); }
};

// ── GET /api/auth/me ──────────────────────────────────────────────────────
exports.getMe = async (req, res, next) => {
  try {
    const [rows] = await db.query(
      "SELECT id, name, email, phone, created_at FROM users WHERE id = ?",
      [req.user.id]
    );
    if (!rows.length)
      return res.status(404).json({ success: false, message: "User not found." });

    res.status(200).json({ success: true, user: rows[0] });
  } catch (err) { next(err); }
};
