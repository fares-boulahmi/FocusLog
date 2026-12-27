import { OAuth2Client } from "google-auth-library";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import HttpError from "../utils/HttpError.js";

const google = new OAuth2Client();
const publicUser = ({ _id, email, name, picture, role }) => ({
  _id,
  email,
  name,
  picture,
  role,
});

export async function googleLogin(req, res) {
  const credential = req.body?.credential;
  if (typeof credential !== "string" || credential.length > 5000)
    throw new HttpError(400, "Missing Google credential");
  let profile;
  try {
    const ticket = await google.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    profile = ticket.getPayload();
  } catch {
    throw new HttpError(401, "Google sign-in failed");
  }
  const { sub: googleId, email, name, picture } = profile;
  const user = await User.findOneAndUpdate(
    { googleId },
    { $set: { email, name, picture } },
    { upsert: true, returnDocument: "after" },
  );
  const token = jwt.sign({ role: user.role }, process.env.JWT_SECRET, {
    subject: String(user._id),
    expiresIn: "7d",
  });
  res.json({ token, user: publicUser(user) });
}

export async function me(req, res) {
  const user = await User.findById(req.user.id);
  if (!user) throw new HttpError(401, "Please log in");
  res.json({ user: publicUser(user) });
}
