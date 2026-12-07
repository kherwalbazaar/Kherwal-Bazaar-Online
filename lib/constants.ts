export const GUEST_USER_NAME = "Guest User"

/** Guest name stored by older builds; normalized to GUEST_USER_NAME on read. */
export const LEGACY_GUEST_USER_NAME = "Kherwal Guest"

export function normalizeGuestName(name?: string | null): string {
  return name === LEGACY_GUEST_USER_NAME ? GUEST_USER_NAME : String(name || "")
}

export const DEFAULT_CATEGORIES = [
    { id: "man", name: "Man", color: "bg-[#173B65]", subtitle: "Shop Men's", image: "https://ik.imagekit.io/kherwalbazaar/Man.png?updatedAt=1765775617439" },
    { id: "women", name: "Woman", color: "bg-[#087F5B]", subtitle: "Shop Women's", image: "https://ik.imagekit.io/kherwalbazaar/Women.png?updatedAt=1765775701461" },
    { id: "kids", name: "Kids", color: "bg-[#173B65]", subtitle: "For Little Ones", image: "https://ik.imagekit.io/kherwalbazaar/kids.png?updatedAt=1765775581014" },
    { id: "books", name: "Books", color: "bg-[#087F5B]", subtitle: "Read & Learn", image: "https://ik.imagekit.io/kherwalbazaar/Books.png?updatedAt=1765775651995" },
    { id: "t-shirts", name: "T-Shirts", color: "bg-[#173B65]", subtitle: "Fresh Prints", image: "https://ik.imagekit.io/kherwalbazaar/T-Shirt.png?updatedAt=1760068030543" },
    { id: "inner", name: "Inner", color: "bg-[#087F5B]", subtitle: "Essentials", image: "https://ik.imagekit.io/kherwalbazaar/Inner.png?updatedAt=1739335242944" },
    { id: "bags", name: "Bags", color: "bg-[#173B65]", subtitle: "Carry Stylish", image: "https://ik.imagekit.io/kherwalbazaar/Bags.jpg?updatedAt=1743923113390" },
    { id: "blouse", name: "Blouse", color: "bg-[#087F5B]", subtitle: "Traditional", image: "https://ik.imagekit.io/kherwalbazaar/blouse?updatedAt=1760067136045" },
    { id: "gamchha", name: "Gamchha", color: "bg-[#173B65]", subtitle: "Handloom", image: "https://ik.imagekit.io/kherwalbazaar/Gamchha.png?updatedAt=1743924427916" },
]
