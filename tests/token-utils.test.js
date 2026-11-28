import test from "node:test";
import assert from "node:assert/strict";

process.env.NODE_ENV = "test";
process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/moment-borka-test";
process.env.CLIENT_URL = "http://localhost:3000";
process.env.JWT_ACCESS_SECRET = "test_only_secret_with_at_least_32_characters";
process.env.JWT_ACCESS_EXPIRES_IN = "15m";

const {
  generateAccessToken,
  generateRefreshToken,
  hashToken,
  generateTokenFamily,
} = await import("../src/utils/generateTokens.js");
const jwt = await import("jsonwebtoken");

test("access token contains the expected subject and access type", () => {
  const token = generateAccessToken("507f1f77bcf86cd799439011");
  const decoded = jwt.default.verify(token, process.env.JWT_ACCESS_SECRET);
  assert.equal(decoded.sub, "507f1f77bcf86cd799439011");
  assert.equal(decoded.type, "access");
});

test("refresh token is a high-entropy opaque token", () => {
  const token = generateRefreshToken();
  assert.equal(typeof token, "string");
  assert.equal(token.length, 128);
  assert.match(token, /^[a-f0-9]+$/);
});

test("refresh token hashing is deterministic and one-way shaped", () => {
  const token = generateRefreshToken();
  const hash = hashToken(token);
  assert.equal(hash, hashToken(token));
  assert.equal(hash.length, 64);
  assert.notEqual(hash, token);
});

test("token families are unique identifiers", () => {
  assert.notEqual(generateTokenFamily(), generateTokenFamily());
});
