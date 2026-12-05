import { invalidateProductsCache } from "./getProducts";

export type ProductActionResponse = {
    status: "success" | "error";
    message?: string;
    data?: any;
};

const API_URL = "https://script.google.com/macros/s/AKfycbxfS9LHroqTnXhbw91D3DyjjjTjMwV_qVKo_v1ZDHvLwf4cSN1MZ4XXfbiU-TfGPYeCRg/exec";

/**
 * Sends a POST request to the Google Sheet Script
 */
async function sendSheetRequest(action: string, payload: any): Promise<ProductActionResponse> {
    try {
        const body = JSON.stringify({
            action,
            ...payload,
        });

        // Use standard fetch. If CORS fails, it throws "TypeError: Failed to fetch"
        const res = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "text/plain;charset=utf-8",
            },
            body: body,
        });

        const text = await res.text();

        // Check for HTML response (Login page)
        if (text.trim().startsWith("<!DOCTYPE html>") || text.includes("accounts.google.com")) {
            return {
                status: "error",
                message: "Permission Error: The Google Apps Script is not public. Please set 'Who has access' to 'Anyone' in the Web App deployment settings."
            };
        }

        try {
            return JSON.parse(text);
        } catch {
            console.warn("Non-JSON response from sheet:", text);
            return { status: "success", message: "Request sent (blind)" };
        }
    } catch (error: any) {
        console.error("Sheet API Error:", error);
        if (error.name === "TypeError" && error.message === "Failed to fetch") {
            return {
                status: "error",
                message: "Connection Failed (CORS). This usually means the Google Apps Script URL is wrong or permissions are not set to 'Anyone'."
            };
        }
        return { status: "error", message: error.message };
    }
}

export async function addProductToSheet(product: any) {
    const res = await sendSheetRequest("create", { data: product });
    if (res.status === "success") invalidateProductsCache();
    return res;
}

export async function updateProductInSheet(product: any) {
    const res = await sendSheetRequest("update", { data: product });
    if (res.status === "success") invalidateProductsCache();
    return res;
}

export async function deleteProductFromSheet(slug: string) {
    const res = await sendSheetRequest("delete", { slug });
    if (res.status === "success") invalidateProductsCache();
    return res;
}
