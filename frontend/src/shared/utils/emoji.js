// Picks an emoji from what a transaction is called (its category or source), so
// nobody has to choose an icon. Pure text matching: no library, no network.
//
// How a name is read:
//   1. Exact: whole words (an optional plural "s"/"es" is allowed), so "car" matches
//      "Cars" but not "Carpenter". Rules are tried in order and the first match wins,
//      so specific phrases come before general words ("rent received" before "rent").
//   2. Typos: if nothing matched, long words are compared to the vocabulary and one
//      slip is forgiven ("groceris", "electrcity", "restraunt").
//   3. Otherwise null, and the caller falls back to a letter tile.
//
// To teach it a new word: add it to the right `rule(...)` line below (lowercase).

// `income(...)` rules only apply to income sources; `rule(...)` rules to both types.
// Same word, different meaning: income "Rent" is rental income, expense "Rent" a home.
const rule = (emoji, ...keywords) => ({ emoji, keywords, scope: null })
const income = (emoji, ...keywords) => ({ emoji, keywords, scope: 'income' })
// Applies only when the caller says the name is an income source.
const incomeOnly = (emoji, ...keywords) => ({
  emoji,
  keywords,
  scope: 'income!',
})

const RULES = [
  // ---- Income: phrases that would otherwise hit an expense word come first
  income('🏘️', 'rent received', 'rental income', 'rent income', 'tenant'),
  incomeOnly('🏘️', 'rent', 'rental'),
  income(
    '💼',
    'salary',
    'salaries',
    'paycheck',
    'paycheque',
    'payroll',
    'wage',
    'stipend',
    'pay slip',
    'ctc'
  ),
  income(
    '💻',
    'freelance',
    'freelancing',
    'consulting',
    'contract work',
    'side hustle',
    'gig',
    'upwork',
    'fiverr',
    'client payment',
    'project payment'
  ),
  income('🎉', 'bonus', 'incentive', 'commission', 'reward', 'award'),
  rule('🪙', 'gold', 'silver', 'sovereign gold bond', 'sgb', 'digital gold'),
  rule(
    '📈',
    'investment',
    'invest',
    'stock',
    'share',
    'mutual fund',
    'sip',
    'equity',
    'crypto',
    'bitcoin',
    'ethereum',
    'trading',
    'demat',
    'ppf',
    'nps',
    'etf',
    'bond',
    'zerodha',
    'groww'
  ),
  rule(
    '🏦',
    'interest',
    'fd',
    'fixed deposit',
    'recurring deposit',
    'saving',
    'savings'
  ),
  income(
    '💰',
    'dividend',
    'profit',
    'investment return',
    'capital gain',
    'earnings'
  ),
  rule(
    '↩️',
    'refund',
    'cashback',
    'reimburse',
    'reimbursement',
    'chargeback',
    'money back'
  ),
  rule('🤝', 'udhaar', 'udhar', 'borrowed', 'lent', 'paid back', 'loan repaid'),
  income('💵', 'pocket money', 'allowance', 'cash received', 'cash deposit'),

  // ---- Housing & bills
  rule('💍', 'jewellery', 'jewelry', 'ornament', 'diamond', 'necklace'),
  rule(
    '🏠',
    'rent',
    'rental',
    'kiraya',
    'housing',
    'house',
    'mortgage',
    'maintenance',
    'society',
    'flat',
    'apartment',
    'pg'
  ),
  rule(
    '💡',
    'electricity',
    'electric',
    'bijli',
    'power',
    'utility',
    'utilities',
    'energy',
    'light bill',
    'eb bill'
  ),
  rule('💧', 'water', 'paani'),
  rule(
    '📶',
    'internet',
    'wifi',
    'wi-fi',
    'broadband',
    'fibre',
    'fiber',
    'router',
    'jiofiber'
  ),
  rule('📡', 'dth', 'tata play', 'dish tv', 'cable', 'set top box'),
  rule(
    '📱',
    'phone',
    'mobile',
    'recharge',
    'prepaid',
    'postpaid',
    'data pack',
    'telecom',
    'jio',
    'airtel',
    'bsnl',
    'sim'
  ),
  rule('🔥', 'gas', 'lpg', 'cylinder', 'png', 'indane'),

  // ---- Education, taxes, loans, insurance
  rule(
    '🎓',
    'education',
    'school',
    'college',
    'tuition',
    'course',
    'class',
    'exam',
    'university',
    'coaching',
    'learning',
    'udemy',
    'coursera',
    'byju',
    'unacademy',
    'kindergarten'
  ),
  rule('⚖️', 'lawyer', 'legal', 'court', 'advocate'),
  rule(
    '🏦',
    'emi',
    'loan',
    'credit card',
    'repayment',
    'home loan',
    'car loan',
    'debt'
  ),
  rule(
    '🧾',
    'bill',
    'tax',
    'gst',
    'itr',
    'challan',
    'fee',
    'fine',
    'penalty',
    'stamp duty'
  ),
  rule('🛡️', 'insurance', 'premium', 'lic', 'policy', 'mediclaim', 'term plan'),

  // Occasions beat what is bought for them ("birthday cake", "mom's birthday").
  rule(
    '🎁',
    'gift',
    'present',
    'wedding',
    'birthday',
    'celebration',
    'anniversary',
    'party',
    'shagun',
    'eidi',
    'rakhi',
    'christmas'
  ),

  // ---- Food & drink
  rule(
    '🛒',
    'grocery',
    'groceries',
    'kirana',
    'supermarket',
    'bigbasket',
    'blinkit',
    'zepto',
    'instamart',
    'dmart',
    'jiomart',
    'vegetable',
    'sabzi',
    'fruit',
    'milk',
    'doodh',
    'eggs',
    'bread',
    'atta'
  ),
  rule(
    '☕',
    'coffee',
    'cafe',
    'café',
    'chai',
    'tea',
    'starbucks',
    'ccd',
    'chaayos',
    'latte',
    'cappuccino'
  ),
  rule(
    '🍕',
    'pizza',
    'burger',
    'fast food',
    'snack',
    'fries',
    'sandwich',
    'momos',
    'dominos',
    'kfc',
    'mcdonald',
    'subway'
  ),
  rule('🍜', 'noodles', 'ramen', 'maggi', 'chinese', 'pasta'),
  rule(
    '🍛',
    'biryani',
    'thali',
    'curry',
    'dosa',
    'idli',
    'paratha',
    'roti',
    'north indian',
    'south indian'
  ),
  rule(
    '🍰',
    'dessert',
    'cake',
    'ice cream',
    'icecream',
    'sweets',
    'mithai',
    'bakery',
    'chocolate'
  ),
  rule('🥤', 'juice', 'soda', 'cold drink', 'smoothie', 'shake', 'lassi'),
  rule(
    '🍽️',
    'food',
    'dining',
    'restaurant',
    'lunch',
    'dinner',
    'breakfast',
    'meal',
    'swiggy',
    'zomato',
    'takeaway',
    'takeout',
    'eating out',
    'canteen',
    'tiffin',
    'khana',
    'nashta',
    'mess',
    'dhaba',
    'eatsure'
  ),
  rule(
    '🍺',
    'bar',
    'beer',
    'wine',
    'alcohol',
    'drink',
    'pub',
    'whisky',
    'vodka',
    'liquor',
    'cocktail'
  ),
  rule('🚬', 'cigarette', 'smoking', 'tobacco', 'smoke'),

  // ---- Getting around
  rule('⛽', 'fuel', 'petrol', 'diesel', 'cng', 'gasoline'),
  rule(
    '🚕',
    'uber',
    'ola',
    'rapido',
    'taxi',
    'cab',
    'auto rickshaw',
    'rickshaw',
    'indrive',
    'bike taxi'
  ),
  rule(
    '✈️',
    'flight',
    'airfare',
    'airline',
    'air ticket',
    'indigo',
    'vistara',
    'air india',
    'spicejet'
  ),
  rule(
    '🏨',
    'hotel',
    'stay',
    'airbnb',
    'resort',
    'hostel',
    'lodging',
    'oyo',
    'homestay'
  ),
  rule(
    '🚆',
    'train',
    'railway',
    'irctc',
    'metro',
    'bus',
    'commute',
    'transport',
    'transit',
    'toll',
    'fastag',
    'redbus'
  ),
  rule('🏍️', 'bike', 'motorcycle', 'scooter', 'two wheeler', 'helmet'),
  rule('🚗', 'car', 'vehicle', 'parking', 'car repair', 'car wash', 'driver'),
  rule(
    '🧳',
    'travel',
    'trip',
    'vacation',
    'holiday',
    'tour',
    'tourism',
    'visa',
    'passport',
    'luggage',
    'trek'
  ),

  // ---- Family, pets, kids
  rule('🐾', 'pet', 'dog', 'cat', 'vet', 'veterinary', 'pet grooming'),
  rule(
    '🧸',
    'kid',
    'child',
    'children',
    'baby',
    'toy',
    'daycare',
    'nursery',
    'diaper',
    'creche'
  ),
  rule('👪', 'family', 'parents', 'mom', 'dad', 'mummy', 'papa'),

  // ---- Shopping & lifestyle
  rule('👟', 'sneakers', 'sandals', 'footwear', 'shoe'),
  rule(
    '👕',
    'clothes',
    'clothing',
    'clothe',
    'apparel',
    'fashion',
    'myntra',
    'garment',
    'shirt',
    'jeans',
    'saree',
    'kurta',
    'dress',
    'tailor',
    'ajio',
    'zara'
  ),
  rule('👓', 'glasses', 'spectacles', 'lenses', 'optical'),
  rule(
    '💄',
    'beauty',
    'salon',
    'spa',
    'cosmetics',
    'grooming',
    'haircut',
    'skincare',
    'makeup',
    'barber',
    'parlour',
    'facial',
    'nykaa'
  ),
  rule(
    '🛍️',
    'shopping',
    'amazon',
    'flipkart',
    'mall',
    'retail',
    'purchase',
    'ecommerce',
    'e-commerce',
    'meesho'
  ),
  rule('🎧', 'headphones', 'earbuds', 'speaker', 'earphones'),
  rule('🖥️', 'laptop', 'computer', 'macbook', 'keyboard', 'monitor'),
  rule(
    '📦',
    'furniture',
    'appliance',
    'electronics',
    'gadget',
    'household',
    'home goods',
    'courier',
    'parcel'
  ),
  rule(
    '🏋️',
    'gym',
    'fitness',
    'workout',
    'yoga',
    'sports',
    'cult',
    'cultfit',
    'protein',
    'supplement',
    'swimming',
    'trainer'
  ),
  rule('⚽', 'football', 'cricket', 'badminton', 'tennis', 'turf'),
  rule(
    '🎬',
    'movie',
    'cinema',
    'film',
    'theatre',
    'theater',
    'entertainment',
    'bookmyshow',
    'concert',
    'show',
    'pvr',
    'inox',
    'multiplex',
    'popcorn'
  ),
  rule(
    '🎮',
    'game',
    'gaming',
    'playstation',
    'xbox',
    'steam',
    'nintendo',
    'bgmi',
    'valorant'
  ),
  rule(
    '🎵',
    'music',
    'spotify',
    'gaana',
    'jiosaavn',
    'youtube music',
    'apple music'
  ),
  rule(
    '📺',
    'netflix',
    'prime video',
    'prime',
    'hotstar',
    'disney',
    'youtube',
    'streaming',
    'subscription',
    'ott',
    'membership',
    'sonyliv',
    'zee5',
    'jiocinema'
  ),
  rule(
    '☁️',
    'hosting',
    'domain',
    'aws',
    'azure',
    'cloud',
    'github',
    'vercel',
    'icloud',
    'google one',
    'app store',
    'play store',
    'software'
  ),
  rule(
    '📚',
    'book',
    'kindle',
    'library',
    'stationery',
    'magazine',
    'newspaper'
  ),
  rule('🪔', 'diwali', 'puja', 'pooja', 'aarti', 'temple', 'festival'),
  rule('🙏', 'donation', 'charity', 'ngo', 'zakat', 'tithe'),

  // ---- Health
  rule(
    '🩺',
    'health',
    'medical',
    'medicine',
    'pharmacy',
    'chemist',
    'doctor',
    'hospital',
    'clinic',
    'dental',
    'dentist',
    'checkup',
    'therapy',
    'lab test',
    'apollo',
    'pharmeasy',
    'netmeds',
    'dawai',
    'dawa',
    'consultation',
    'surgery'
  ),

  // ---- Work, home services, misc
  rule('💼', 'office', 'business', 'work', 'salary advance', 'coworking'),
  rule(
    '🔧',
    'tool',
    'hardware',
    'plumber',
    'electrician',
    'handyman',
    'renovation',
    'repair',
    'mechanic',
    'servicing'
  ),
  rule('🧺', 'laundry', 'dhobi', 'dry clean', 'ironing'),
  rule('🧹', 'cleaning', 'maid', 'housekeeping', 'domestic help', 'bai'),
  rule('🌱', 'garden', 'plant'),
  rule(
    '💸',
    'transfer',
    'upi',
    'sent money',
    'send money',
    'phonepe',
    'gpay',
    'google pay',
    'paytm',
    'neft',
    'imps',
    'rtgs',
    'remittance'
  ),
  rule('🏧', 'atm', 'cash withdrawal', 'withdrawal', 'cash'),
  rule('📌', 'misc', 'miscellaneous', 'other', 'others', 'general'),
]

// ---- Exact matching ---------------------------------------------------------

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// "wi-fi" matches "wifi" and "wi fi"; spaces match any run of spaces or hyphens.
const pattern = (keyword) =>
  keyword
    .split('-')
    .map((part) => escape(part).replace(/\s+/g, '[\\s-]+'))
    .join('[\\s-]?')

// `u` keeps accented letters ("café") working with the word-edge lookarounds.
const COMPILED = RULES.map(({ emoji, keywords, scope }) => [
  emoji,
  scope,
  new RegExp(
    `(?<![\\p{L}\\p{N}])(?:${keywords.map(pattern).join('|')})(?:es|s)?(?![\\p{L}\\p{N}])`,
    'iu'
  ),
])

// ---- Typo tolerance ---------------------------------------------------------

// Edit distance with swaps counting as one slip ("recieve" -> "receive").
const distance = (a, b, limit) => {
  if (Math.abs(a.length - b.length) > limit) return limit + 1
  const rows = [Array.from({ length: b.length + 1 }, (_, j) => j)]
  for (let i = 1; i <= a.length; i++) {
    rows[i] = [i]
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      rows[i][j] = Math.min(
        rows[i - 1][j] + 1,
        rows[i][j - 1] + 1,
        rows[i - 1][j - 1] + cost
      )
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1)
    }
  }
  return rows[a.length][b.length]
}

// One-word keywords of 6+ letters are the typo vocabulary (short words would
// collide: "salad" must never become "salary").
const WORDS = RULES.flatMap(({ emoji, keywords, scope }, order) =>
  keywords
    .filter((k) => /^\p{L}{6,}$/u.test(k))
    .map((word) => ({ word, emoji, order, scope }))
)

// Does a rule apply to this type? No type given: everything but the typed-only rules.
const applies = (scope, type) =>
  !scope || (type ? scope.replace('!', '') === type : scope === 'income')

const fuzzy = (text, type) => {
  let best = null
  for (const token of text.toLowerCase().match(/\p{L}{6,}/gu) ?? []) {
    const limit = token.length >= 9 ? 2 : 1
    for (const entry of WORDS) {
      if (!applies(entry.scope, type)) continue
      const d = distance(token, entry.word, limit)
      if (d > limit) continue
      if (!best || d < best.d || (d === best.d && entry.order < best.order))
        best = { d, order: entry.order, emoji: entry.emoji }
    }
  }
  return best?.emoji ?? null
}

// Names repeat constantly (every row of "Groceries"), so remember the answers.
const cache = new Map()

const lookup = (text, type) => {
  for (const [emoji, scope, re] of COMPILED) {
    if (applies(scope, type) && re.test(text)) return emoji
  }
  return fuzzy(text, type)
}

// `type` ('income' | 'expense') keeps income-only meanings (salary, rental income)
// off expenses; omit it when the type isn't known.
export const emojiFor = (name, type) => {
  const text = String(name ?? '').trim()
  if (!text) return null
  const key = `${type ?? ''}|${text}`
  if (!cache.has(key)) {
    if (cache.size > 500) cache.clear()
    cache.set(key, lookup(text, type))
  }
  return cache.get(key)
}
