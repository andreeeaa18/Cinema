import { InvalidDataException } from "./exceptions.js";

const MIN_LENGTH = 12;

export function assertStrongPassword(password) {
  if (!isStrongPassword(password)) {
    throw new InvalidDataException(
      "Parola trebuie sa aiba minim 12 caractere, fara spatii, cu litere mari, litere mici, cifre si simboluri",
    );
  }
}

function isStrongPassword(password) {
  if (typeof password !== "string") return false;

  const isLongEnough = password.length >= MIN_LENGTH;
  const hasWhitespace = /\s/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasUppercase = /[A-Z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9\s]/.test(password);

  return isLongEnough && !hasWhitespace && hasLowercase && hasUppercase && hasDigit && hasSymbol;
}
