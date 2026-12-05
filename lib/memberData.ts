
export type PaymentHistory = {
    id: string
    date: string
    amount: number
    description?: string
}

export type Member = {
    id: string
    name: string
    paymentHistory: PaymentHistory[]
}

export const members: Member[] = [
    {
        id: "MEM001",
        name: "John Doe",
        paymentHistory: [
            { id: "TXN1", date: "2023-01-15", amount: 1000, description: "Monthly Fee" },
            { id: "TXN2", date: "2023-02-15", amount: 1000, description: "Monthly Fee" },
        ],
    },
    {
        id: "MEM002",
        name: "Jane Smith",
        paymentHistory: [
            { id: "TXN3", date: "2023-01-20", amount: 1000, description: "Monthly Fee" },
        ],
    },
]

export function getTotalCollection() {
    return members.reduce((total, member) => {
        return total + (member.paymentHistory?.reduce((sum, p) => sum + p.amount, 0) || 0)
    }, 0)
}
