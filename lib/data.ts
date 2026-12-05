export interface City {
  name: string;
  tz: string;
}
export interface Country {
  name: string;
  code: string; // ISO 3166-1 alpha-2, used for flags and the Nager.Date holiday API
  cities: City[];
  /** weekday numbers, 0 = Sunday ... 6 = Saturday */
  weekend: number[];
  workStart: number;
  workEnd: number;
}

const W = [0, 6]; // Sat + Sun, the default for most of the world

const c = (
  name: string,
  code: string,
  cities: [string, string][],
  weekend: number[] = W,
  workStart = 9,
  workEnd = 17,
): Country => ({
  name,
  code,
  cities: cities.map(([n, tz]) => ({ name: n, tz })),
  weekend,
  workStart,
  workEnd,
});

export const COUNTRIES: Country[] = [
  c("United States", "US", [
    ["New York", "America/New_York"],
    ["Boston", "America/New_York"],
    ["Miami", "America/New_York"],
    ["Chicago", "America/Chicago"],
    ["Austin", "America/Chicago"],
    ["Denver", "America/Denver"],
    ["Phoenix", "America/Phoenix"],
    ["Los Angeles", "America/Los_Angeles"],
    ["San Francisco", "America/Los_Angeles"],
    ["Seattle", "America/Los_Angeles"],
  ]),
  c("Canada", "CA", [
    ["Toronto", "America/Toronto"],
    ["Montreal", "America/Toronto"],
    ["Calgary", "America/Edmonton"],
    ["Vancouver", "America/Vancouver"],
  ]),
  c("United Kingdom", "GB", [
    ["London", "Europe/London"],
    ["Edinburgh", "Europe/London"],
    ["Manchester", "Europe/London"],
  ]),
  c("Germany", "DE", [
    ["Berlin", "Europe/Berlin"],
    ["Munich", "Europe/Berlin"],
    ["Hamburg", "Europe/Berlin"],
    ["Frankfurt", "Europe/Berlin"],
  ]),
  c("France", "FR", [["Paris", "Europe/Paris"], ["Lyon", "Europe/Paris"]]),
  c("Netherlands", "NL", [["Amsterdam", "Europe/Amsterdam"], ["Rotterdam", "Europe/Amsterdam"]]),
  c("Spain", "ES", [["Madrid", "Europe/Madrid"], ["Barcelona", "Europe/Madrid"]]),
  c("Italy", "IT", [["Rome", "Europe/Rome"], ["Milan", "Europe/Rome"]]),
  c("Portugal", "PT", [["Lisbon", "Europe/Lisbon"]]),
  c("Ireland", "IE", [["Dublin", "Europe/Dublin"]]),
  c("Switzerland", "CH", [["Zurich", "Europe/Zurich"], ["Geneva", "Europe/Zurich"]]),
  c("Austria", "AT", [["Vienna", "Europe/Vienna"]]),
  c("Belgium", "BE", [["Brussels", "Europe/Brussels"]]),
  c("Sweden", "SE", [["Stockholm", "Europe/Stockholm"]]),
  c("Norway", "NO", [["Oslo", "Europe/Oslo"]]),
  c("Denmark", "DK", [["Copenhagen", "Europe/Copenhagen"]]),
  c("Finland", "FI", [["Helsinki", "Europe/Helsinki"]]),
  c("Poland", "PL", [["Warsaw", "Europe/Warsaw"], ["Krakow", "Europe/Warsaw"]]),
  c("Greece", "GR", [["Athens", "Europe/Athens"]]),
  c("Turkey", "TR", [["Istanbul", "Europe/Istanbul"], ["Ankara", "Europe/Istanbul"]]),
  c("United Arab Emirates", "AE", [["Dubai", "Asia/Dubai"], ["Abu Dhabi", "Asia/Dubai"]]),
  c("Saudi Arabia", "SA", [["Riyadh", "Asia/Riyadh"], ["Jeddah", "Asia/Riyadh"]], [5, 6]),
  c("Qatar", "QA", [["Doha", "Asia/Qatar"]], [5, 6]),
  c("Kuwait", "KW", [["Kuwait City", "Asia/Kuwait"]], [5, 6]),
  c("Israel", "IL", [["Tel Aviv", "Asia/Jerusalem"]], [5, 6]),
  c("Egypt", "EG", [["Cairo", "Africa/Cairo"]], [5, 6]),
  c("South Africa", "ZA", [["Johannesburg", "Africa/Johannesburg"], ["Cape Town", "Africa/Johannesburg"]]),
  c("Nigeria", "NG", [["Lagos", "Africa/Lagos"]]),
  c("Kenya", "KE", [["Nairobi", "Africa/Nairobi"]]),
  c("Pakistan", "PK", [["Karachi", "Asia/Karachi"], ["Lahore", "Asia/Karachi"], ["Islamabad", "Asia/Karachi"]], W, 9, 18),
  c("India", "IN", [["Delhi", "Asia/Kolkata"], ["Mumbai", "Asia/Kolkata"], ["Bangalore", "Asia/Kolkata"]], [0], 9, 18),
  c("Bangladesh", "BD", [["Dhaka", "Asia/Dhaka"]], [5, 6], 10, 18),
  c("Nepal", "NP", [["Kathmandu", "Asia/Kathmandu"]], [6], 10, 17),
  c("Philippines", "PH", [["Manila", "Asia/Manila"], ["Cebu", "Asia/Manila"]]),
  c("Singapore", "SG", [["Singapore", "Asia/Singapore"]]),
  c("Malaysia", "MY", [["Kuala Lumpur", "Asia/Kuala_Lumpur"]]),
  c("Indonesia", "ID", [["Jakarta", "Asia/Jakarta"], ["Bali", "Asia/Makassar"]]),
  c("Vietnam", "VN", [["Ho Chi Minh City", "Asia/Ho_Chi_Minh"], ["Hanoi", "Asia/Ho_Chi_Minh"]]),
  c("Thailand", "TH", [["Bangkok", "Asia/Bangkok"]]),
  c("Japan", "JP", [["Tokyo", "Asia/Tokyo"], ["Osaka", "Asia/Tokyo"]]),
  c("China", "CN", [["Shanghai", "Asia/Shanghai"], ["Beijing", "Asia/Shanghai"], ["Shenzhen", "Asia/Shanghai"]]),
  c("Hong Kong", "HK", [["Hong Kong", "Asia/Hong_Kong"]]),
  c("South Korea", "KR", [["Seoul", "Asia/Seoul"]]),
  c("Australia", "AU", [
    ["Sydney", "Australia/Sydney"],
    ["Melbourne", "Australia/Melbourne"],
    ["Brisbane", "Australia/Brisbane"],
    ["Adelaide", "Australia/Adelaide"],
    ["Perth", "Australia/Perth"],
  ]),
  c("New Zealand", "NZ", [["Auckland", "Pacific/Auckland"], ["Wellington", "Pacific/Auckland"]]),
  c("Brazil", "BR", [["Sao Paulo", "America/Sao_Paulo"], ["Rio de Janeiro", "America/Sao_Paulo"]]),
  c("Mexico", "MX", [["Mexico City", "America/Mexico_City"], ["Guadalajara", "America/Mexico_City"]]),
  c("Argentina", "AR", [["Buenos Aires", "America/Argentina/Buenos_Aires"]]),
  c("Chile", "CL", [["Santiago", "America/Santiago"]]),
  c("Colombia", "CO", [["Bogota", "America/Bogota"]]),
];

export interface CountryExtras {
  capital: string;
  currency: string;
  languages: string;
  callingCode: string;
}

/**
 * Static almanac facts. These used to come from the REST Countries API, but
 * its free v3.1 endpoints were deprecated and now redirect to an error, so
 * the facts are embedded instead — they change rarely and this never breaks.
 */
export const EXTRAS: Record<string, CountryExtras> = {
  US: { capital: "Washington, D.C.", currency: "US Dollar ($)", languages: "English", callingCode: "+1" },
  CA: { capital: "Ottawa", currency: "Canadian Dollar ($)", languages: "English, French", callingCode: "+1" },
  GB: { capital: "London", currency: "Pound Sterling (£)", languages: "English", callingCode: "+44" },
  DE: { capital: "Berlin", currency: "Euro (€)", languages: "German", callingCode: "+49" },
  FR: { capital: "Paris", currency: "Euro (€)", languages: "French", callingCode: "+33" },
  NL: { capital: "Amsterdam", currency: "Euro (€)", languages: "Dutch", callingCode: "+31" },
  ES: { capital: "Madrid", currency: "Euro (€)", languages: "Spanish", callingCode: "+34" },
  IT: { capital: "Rome", currency: "Euro (€)", languages: "Italian", callingCode: "+39" },
  PT: { capital: "Lisbon", currency: "Euro (€)", languages: "Portuguese", callingCode: "+351" },
  IE: { capital: "Dublin", currency: "Euro (€)", languages: "English, Irish", callingCode: "+353" },
  CH: { capital: "Bern", currency: "Swiss Franc (CHF)", languages: "German, French, Italian", callingCode: "+41" },
  AT: { capital: "Vienna", currency: "Euro (€)", languages: "German", callingCode: "+43" },
  BE: { capital: "Brussels", currency: "Euro (€)", languages: "Dutch, French, German", callingCode: "+32" },
  SE: { capital: "Stockholm", currency: "Swedish Krona (kr)", languages: "Swedish", callingCode: "+46" },
  NO: { capital: "Oslo", currency: "Norwegian Krone (kr)", languages: "Norwegian", callingCode: "+47" },
  DK: { capital: "Copenhagen", currency: "Danish Krone (kr)", languages: "Danish", callingCode: "+45" },
  FI: { capital: "Helsinki", currency: "Euro (€)", languages: "Finnish, Swedish", callingCode: "+358" },
  PL: { capital: "Warsaw", currency: "Polish Zloty (zł)", languages: "Polish", callingCode: "+48" },
  GR: { capital: "Athens", currency: "Euro (€)", languages: "Greek", callingCode: "+30" },
  TR: { capital: "Ankara", currency: "Turkish Lira (₺)", languages: "Turkish", callingCode: "+90" },
  AE: { capital: "Abu Dhabi", currency: "UAE Dirham (د.إ)", languages: "Arabic", callingCode: "+971" },
  SA: { capital: "Riyadh", currency: "Saudi Riyal (ر.س)", languages: "Arabic", callingCode: "+966" },
  QA: { capital: "Doha", currency: "Qatari Riyal (ر.ق)", languages: "Arabic", callingCode: "+974" },
  KW: { capital: "Kuwait City", currency: "Kuwaiti Dinar (د.ك)", languages: "Arabic", callingCode: "+965" },
  IL: { capital: "Jerusalem", currency: "Israeli Shekel (₪)", languages: "Hebrew", callingCode: "+972" },
  EG: { capital: "Cairo", currency: "Egyptian Pound (£)", languages: "Arabic", callingCode: "+20" },
  ZA: { capital: "Pretoria", currency: "South African Rand (R)", languages: "Zulu, Xhosa, Afrikaans, English, and others", callingCode: "+27" },
  NG: { capital: "Abuja", currency: "Nigerian Naira (₦)", languages: "English", callingCode: "+234" },
  KE: { capital: "Nairobi", currency: "Kenyan Shilling (Sh)", languages: "English, Swahili", callingCode: "+254" },
  PK: { capital: "Islamabad", currency: "Pakistani Rupee (₨)", languages: "Urdu, English", callingCode: "+92" },
  IN: { capital: "New Delhi", currency: "Indian Rupee (₹)", languages: "Hindi, English", callingCode: "+91" },
  BD: { capital: "Dhaka", currency: "Bangladeshi Taka (৳)", languages: "Bengali", callingCode: "+880" },
  NP: { capital: "Kathmandu", currency: "Nepalese Rupee (₨)", languages: "Nepali", callingCode: "+977" },
  PH: { capital: "Manila", currency: "Philippine Peso (₱)", languages: "Filipino, English", callingCode: "+63" },
  SG: { capital: "Singapore", currency: "Singapore Dollar ($)", languages: "English, Malay, Mandarin, Tamil", callingCode: "+65" },
  MY: { capital: "Kuala Lumpur", currency: "Malaysian Ringgit (RM)", languages: "Malay", callingCode: "+60" },
  ID: { capital: "Jakarta", currency: "Indonesian Rupiah (Rp)", languages: "Indonesian", callingCode: "+62" },
  VN: { capital: "Hanoi", currency: "Vietnamese Dong (₫)", languages: "Vietnamese", callingCode: "+84" },
  TH: { capital: "Bangkok", currency: "Thai Baht (฿)", languages: "Thai", callingCode: "+66" },
  JP: { capital: "Tokyo", currency: "Japanese Yen (¥)", languages: "Japanese", callingCode: "+81" },
  CN: { capital: "Beijing", currency: "Chinese Yuan (¥)", languages: "Mandarin", callingCode: "+86" },
  HK: { capital: "Hong Kong", currency: "Hong Kong Dollar ($)", languages: "Chinese, English", callingCode: "+852" },
  KR: { capital: "Seoul", currency: "South Korean Won (₩)", languages: "Korean", callingCode: "+82" },
  AU: { capital: "Canberra", currency: "Australian Dollar ($)", languages: "English", callingCode: "+61" },
  NZ: { capital: "Wellington", currency: "New Zealand Dollar ($)", languages: "English, Maori", callingCode: "+64" },
  BR: { capital: "Brasilia", currency: "Brazilian Real (R$)", languages: "Portuguese", callingCode: "+55" },
  MX: { capital: "Mexico City", currency: "Mexican Peso ($)", languages: "Spanish", callingCode: "+52" },
  AR: { capital: "Buenos Aires", currency: "Argentine Peso ($)", languages: "Spanish", callingCode: "+54" },
  CL: { capital: "Santiago", currency: "Chilean Peso ($)", languages: "Spanish", callingCode: "+56" },
  CO: { capital: "Bogota", currency: "Colombian Peso ($)", languages: "Spanish", callingCode: "+57" },
};

export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function findCountry(code: string): Country | undefined {
  return COUNTRIES.find((x) => x.code === code);
}
