
(() => {
    const form = document.querySelector('#form-wrapper form');

    if (!form) return;

    const pageLanguage = window.location.pathname.split('/')[1];

    const language = ['ru', 'ua', 'en', 'he'].includes(pageLanguage)
        ? pageLanguage
        : 'ru';

    const translations = {
        ru: {
            required: "Пожалуйста, заполните имя и телефон.",
            phone: "Введите корректный номер телефона.",
            verification: "Дождитесь завершения проверки безопасности.",
            sending: "Отправляем...",
            success: "✅ Заявка успешно отправлена!",
            error: "❌ Не удалось отправить заявку. Попробуйте ещё раз."
        },
        ua: {
            required: "Будь ласка, заповніть ім'я та телефон.",
            phone: "Введіть коректний номер телефону.",
            verification: "Дочекайтеся завершення перевірки безпеки.",
            sending: "Відправляємо...",
            success: "✅ Заявку успішно відправлено!",
            error: "❌ Не вдалося відправити заявку. Спробуйте ще раз."
        },
        en: {
            required: "Please enter your name and phone number.",
            phone: "Please enter a valid phone number.",
            verification: "Please wait for the security verification.",
            sending: "Sending...",
            success: "✅ Your request was sent successfully!",
            error: "❌ Unable to send your request. Please try again."
        },
        he: {
            required: "נא להזין שם ומספר טלפון.",
            phone: "נא להזין מספר טלפון תקין.",
            verification: "נא להמתין לסיום בדיקת האבטחה.",
            sending: "שולח...",
            success: "✅ הפנייה נשלחה בהצלחה!",
            error: "❌ שליחת הפנייה נכשלה. נא לנסות שוב."
        }
    };

    const t = translations[language];

    let isSending = false;

    form.addEventListener('submit', async function (e) {
        e.preventDefault();

        if (isSending) return;

        const name = form.querySelector('#name').value.trim();
        const phone = form.querySelector('#phone').value.trim();
        const message = form.querySelector('#message').value.trim();

        const submitButton = form.querySelector('#submit-btn');

        if (!name || !phone) {
            alert(t.required);
            return;
        }

        if (phone.replace(/\D/g, '').length < 7) {
            alert(t.phone);
            return;
        }

        

        isSending = true;

        const originalButtonText = submitButton.textContent;

        submitButton.disabled = true;
        submitButton.textContent = t.sending;

        try {
    // Автоматически ожидаем проверки Turnstile
    let turnstileToken = '';

    const deadline = Date.now() + 20000;

    while (!turnstileToken && Date.now() < deadline) {
        turnstileToken = form.querySelector(
            '[name="cf-turnstile-response"]'
        )?.value || '';

        if (!turnstileToken) {
            await new Promise(resolve => setTimeout(resolve, 250));
        }
    }

    if (!turnstileToken) {
        throw new Error("Security verification timeout");
    }

    const response = await fetch(
                "https://moving-website-api.kokos-ibo-58.workers.dev/api/telegram",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        name: name,
                        phone: phone,
                        message: message,
                        language: language,
                        turnstileToken: turnstileToken
                    })
                }
            );

            const data = await response.json();

            if (!response.ok || !data.ok) {
                throw new Error(data.error || "Request failed");
            }

            // Google Ads
            try {
                if (typeof sendGoogleAdsLeadConversion === 'function') {
                    sendGoogleAdsLeadConversion();
                }
            } catch (error) {
                console.warn("Google Ads conversion error");
            }

            alert(t.success);

            form.reset();

        } catch (error) {
            console.error("Form error:", error.message);
            alert(t.error);

        } finally {
            isSending = false;

            submitButton.disabled = false;
            submitButton.textContent = originalButtonText;

            try {
                if (window.turnstile) {
                    window.turnstile.reset('#moving-turnstile');
                }
            } catch (error) {
                console.warn("Turnstile reset error");
            }
        }
    });
})();
