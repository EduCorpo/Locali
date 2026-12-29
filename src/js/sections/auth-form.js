// Клиентская проверка формы входа/регистрации. Режим берётся из модификатора блока.
// Проверка на бэкенде обязательна: клиентскую можно обойти.

const PASSWORD_REGEX = /^(?=.*\p{L})(?=.*\d)(?=.*[^\p{L}\d\s]).{8,}$/u;

const PASSWORD_MESSAGE =
  "Пароль: минимум 8 символов, буквы, цифры и хотя бы один спец-символ";

document.querySelectorAll(".auth-form").forEach((block) => {
  const form = block.querySelector(".auth-form__form");
  if (!form) return;

  const isRegister = block.classList.contains("auth-form--register");
  const password = form.elements.password;
  const repeat = form.elements.password_repeat;

  form.addEventListener("submit", (event) => {
    password.setCustomValidity("");
    repeat.setCustomValidity("");

    if (isRegister) {
      if (!PASSWORD_REGEX.test(password.value)) {
        password.setCustomValidity(PASSWORD_MESSAGE);
      } else if (repeat.value !== password.value) {
        repeat.setCustomValidity("Пароли не совпадают");
      }
    }

    if (!form.checkValidity()) {
      event.preventDefault();
      form.reportValidity();
    }
  });

  if (isRegister) {
    repeat.required = true;
    repeat.addEventListener("input", () => repeat.setCustomValidity(""));
    password.addEventListener("input", () => password.setCustomValidity(""));
  }
});
