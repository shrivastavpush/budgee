// Picks an emoji from what a transaction is called (its category or source), so
// nobody has to choose an icon. Pure text matching: no library, no network.
//
// Each rule is [emoji, regex source]. Patterns match whole words (an optional
// plural "s"/"es" is allowed), so "car" matches "Cars" but not "Carpenter".
// Order matters: the first rule that matches wins, so specific phrases come
// before general ones ("rent received" before "rent").

const RULES = [
  // Income first: phrases that would otherwise hit an expense word.
  ['🏘️', 'rent received|rental income|tenant'],
  ['💼', 'salary|salaries|paycheck|paycheque|payroll|wages?|stipend'],
  ['💻', 'freelance|freelancing|consulting|contract work|side hustle|gig'],
  ['🎉', 'bonus|incentive|commission|reward'],
  [
    '📈',
    'invest(?:ment)?|stocks?|shares?|mutual funds?|sip|equity|crypto|bitcoin|trading|demat|ppf|nps',
  ],
  ['🏦', 'interest|fd|fixed deposit|recurring deposit|savings?'],
  ['💰', 'dividends?|profit|investment returns?'],
  ['↩️', 'refunds?|cashback|reimburse(?:ment)?|chargeback'],

  // Housing & bills
  [
    '🏠',
    'rent|rental|kiraya|housing|house|mortgage|maintenance|society|flat|apartment',
  ],
  ['💡', 'electric(?:ity)?|bijli|power|utilit(?:y|ies)|energy'],
  ['💧', 'water'],
  ['📶', 'internet|wi-?fi|broadband|fibre|fiber'],
  ['📱', 'phone|mobile|recharge|prepaid|postpaid|data pack|telecom'],
  ['🔥', 'gas|lpg|cylinder|png'],

  [
    '🎓',
    'education|school|college|tuition|course|courses|class(?:es)?|exam|university|coaching|learning|udemy',
  ],
  ['🧾', 'bills?|taxes|tax|gst|itr|challan|fees?'],
  ['🏦', 'emi|loans?|credit card|repayment'],
  ['🛡️', 'insurance|premium|lic|policy'],

  // Food & drink
  [
    '🛒',
    'grocer(?:y|ies)|kirana|supermarket|bigbasket|blinkit|zepto|instamart|vegetables?|sabzi|fruits?|milk|doodh',
  ],
  ['☕', 'coffee|cafe|café|chai|tea|starbucks'],
  ['🍕', 'pizza|burger|fast food|snacks?'],
  [
    '🍽️',
    'food|dining|restaurants?|lunch|dinner|breakfast|meals?|swiggy|zomato|takeaway|takeout|eating out|canteen',
  ],
  ['🍺', 'bar|beer|wine|alcohol|drinks?|pub'],

  // Getting around
  ['⛽', 'fuel|petrol|diesel|cng|gasoline'],
  ['🚕', 'uber|ola|rapido|taxi|cab|auto rickshaw|rickshaw'],
  ['✈️', 'flights?|airfare|airline|air ticket'],
  ['🏨', 'hotels?|stay|airbnb|resort|hostel|lodging'],
  ['🚆', 'train|railway|irctc|metro|bus|commute|transport|transit|toll|fastag'],
  ['🚗', 'cars?|vehicle|parking|car repair|bike|scooter'],
  ['🧳', 'travel|trips?|vacation|holiday|tour|tourism'],

  // Shopping & lifestyle
  [
    '👕',
    'clothes|clothing|clothe|apparel|fashion|shoes?|footwear|myntra|garments?',
  ],
  ['🛍️', 'shopping|amazon|flipkart|mall|retail|purchase|ecommerce|e-commerce'],
  ['📦', 'furniture|appliances?|electronics?|gadgets?|household|home goods'],
  ['💄', 'beauty|salon|spa|cosmetics?|grooming|haircut|skincare'],
  ['🏋️', 'gym|fitness|workout|yoga|sports?|cult'],
  [
    '🎬',
    'movies?|cinema|film|theatre|theater|entertainment|bookmyshow|concert|show',
  ],
  ['🎮', 'games?|gaming|playstation|xbox|steam'],
  [
    '📺',
    'netflix|prime video|hotstar|disney|spotify|youtube|streaming|subscriptions?|ott|membership',
  ],
  ['🎵', 'music|concerts?'],
  ['📚', 'books?|kindle|library|stationery'],
  [
    '🎁',
    'gifts?|presents?|donation|charity|wedding|festival|diwali|birthday|celebration',
  ],
  ['🐾', 'pets?|dog|cat|vet|veterinary'],
  ['🧸', 'kids?|child(?:ren)?|baby|toys?|daycare|nursery'],

  // Health & learning
  [
    '🩺',
    'health|medical|medicines?|pharmacy|chemist|doctor|hospital|clinic|dental|dentist|checkup|therapy|lab test',
  ],

  // Work & misc
  ['💼', 'office|business|work|salary advance'],
  ['🔧', 'tools?|hardware|plumber|electrician|handyman|renovation'],
  ['🧺', 'laundry|cleaning|maid|housekeeping|domestic help'],
  ['🌱', 'garden|plants?'],
]

// Compile once. `u` keeps accented letters ("café") working with \b via the lookarounds.
const COMPILED = RULES.map(([emoji, source]) => [
  emoji,
  new RegExp(
    `(?<![\\p{L}\\p{N}])(?:${source})(?:es|s)?(?![\\p{L}\\p{N}])`,
    'iu'
  ),
])

export const emojiFor = (name) => {
  const text = String(name ?? '').trim()
  if (!text) return null
  for (const [emoji, re] of COMPILED) {
    if (re.test(text)) return emoji
  }
  return null
}
