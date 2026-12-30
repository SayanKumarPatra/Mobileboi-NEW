export const DONATION_UPI_ID = 'BHARATPE2D0I0H4R5P81095@unitype';

export async function copyDonationUpiId(): Promise<boolean> {
  let copied = false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(DONATION_UPI_ID);
      copied = true;
    }
  } catch {
    copied = false;
  }

  if (!copied) {
    try {
      const input = document.createElement('input');
      input.value = DONATION_UPI_ID;
      input.setAttribute('readonly', '');
      input.style.position = 'fixed';
      input.style.top = '-9999px';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.focus();
      input.select();
      copied = document.execCommand('copy');
      document.body.removeChild(input);
    } catch {
      copied = false;
    }
  }

  return copied;
}
