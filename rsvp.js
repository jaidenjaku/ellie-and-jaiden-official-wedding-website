// RSVP FORM: shows the right questions and handles the Send button.

// EDIT ME: paste your Google web app link between the quotes.
// It ends in /exec. While this is empty, the form stays in test mode.
const SHEET_LINK = 'https://script.google.com/macros/s/AKfycbyJ3tqc4vCCeh9MzYkYZCZ-7SuT4Wih_NmSX8mOT98UlPLW1EuTVj3ZUI4h1SYN8hBsHg/exec';

const MOST_GUESTS = 10;   // EDIT ME: the most guests one person can add

const form = document.querySelector('#rsvp-form');
const bringingQuestion = document.querySelector('#bringing-question');
const guestNames = document.querySelector('#guest-names');
const guestList = document.querySelector('#guest-list');
const addGuestButton = document.querySelector('#add-guest');
const thankYou = document.querySelector('#thank-you');
const sendButton = document.querySelector('.send-button');
const sendError = document.querySelector('#send-error');

// Shows or hides a question. Hidden questions are skipped when sending.
function show(question, visible) {
  question.hidden = !visible;
  question.disabled = !visible;
}

// Decides which questions to show, based on the answers so far
function updateQuestions() {
  const attending = form.elements.attending.value === 'Yes';
  const bringing = attending && form.elements.bringing.value === 'Yes';

  show(bringingQuestion, attending);
  show(guestNames, bringing);
  if (bringing && guestList.children.length === 0) addGuest();
}

// Adds one more name box
function addGuest() {
  const row = document.createElement('div');
  row.className = 'guest-row';
  row.innerHTML = `
    <label><span></span>
      <input type="text" name="guest" autocomplete="off" required>
    </label>
    <button class="text-button" type="button">Remove</button>`;

  row.querySelector('button').addEventListener('click', () => {
    row.remove();
    numberGuests();
    addGuestButton.focus();
  });

  guestList.append(row);
  numberGuests();
  return row;
}

// Labels the boxes "Guest 1 full name", "Guest 2 full name", and so on
function numberGuests() {
  const rows = [...guestList.children];
  rows.forEach((row, index) => {
    row.querySelector('span').textContent = `Guest ${index + 1} full name`;
    row.querySelector('button').setAttribute('aria-label', `Remove guest ${index + 1}`);
    row.querySelector('button').hidden = rows.length === 1;
  });
  addGuestButton.hidden = rows.length >= MOST_GUESTS;
}

form.addEventListener('change', updateQuestions);
addGuestButton.addEventListener('click', () => addGuest().querySelector('input').focus());

// Runs when Send is pressed and every required box is filled in
form.addEventListener('submit', async event => {
  event.preventDefault();

  const answers = new FormData(form);
  const attending = answers.get('attending') === 'Yes';

  sendButton.disabled = true;
  sendButton.textContent = 'Sending...';
  sendError.hidden = true;

  try {
    if (SHEET_LINK) {
      const response = await fetch(SHEET_LINK, {
        method: 'POST',
        body: JSON.stringify({
          firstName: answers.get('firstName'),
          lastName: answers.get('lastName'),
          email: answers.get('email'),
          attending: answers.get('attending'),
          guests: answers.getAll('guest'),
        }),
      });
      const result = await response.json();
      if (!result.ok) throw new Error('The Google Sheet did not save this RSVP');
    }

    // Saved! Swap the form for the thank-you message.
    document.querySelector('#thanks-yes').hidden = !attending;
    document.querySelector('#thanks-no').hidden = attending;
    document.querySelector('#test-note').hidden = SHEET_LINK !== '';
    form.hidden = true;
    thankYou.hidden = false;
    thankYou.focus();
  } catch (error) {
    // Not saved. Keep the answers and let the guest try again.
    console.error(error);
    sendError.hidden = false;
  }

  sendButton.disabled = false;
  sendButton.textContent = 'Send';
});

// Some browsers remember answers after a refresh, so check them on load
updateQuestions();
