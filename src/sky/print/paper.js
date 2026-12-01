// PAPER SIZES

export const PAPERS = {
  letter: { id: 'letter', name: 'Letter', width: 612, height: 792, page: 'letter', css: ['8.5in', '11in'], ruler: { length: 288, words: 'exactly 4 inches' } },
  a4: { id: 'a4', name: 'A4', width: 595, height: 842, page: 'A4', css: ['210mm', '297mm'], ruler: { length: 283.46, words: 'exactly 10 centimeters' } },
}

const LETTER_PLACES = ['US', 'CA', 'MX', 'PH', 'CL', 'CO', 'VE', 'GT', 'CR', 'PR']



// GUESS

export function guessPaper(language) {
  const region = language?.split('-')[1]?.toUpperCase()

  if (!region) return language?.toLowerCase() === 'en' ? 'letter' : 'a4'

  return LETTER_PLACES.includes(region) ? 'letter' : 'a4'
}
