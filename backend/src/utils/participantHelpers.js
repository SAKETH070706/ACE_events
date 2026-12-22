const PLACEHOLDER_IDS = new Set([
    "",
    "N/A",
    "NA",
    "NONE",
    "NIL",
    "NULL",
    "UNDEFINED",
    "NO",
    "FALSE",
    "-",
    "--",
    "0",
    "NON-ACM",
    "NON ACM",
    "NON-ACE",
    "NON ACE",
    "NON MEMBER",
    "NON-MEMBER",
]);

const MEMBER_TRUE_VALUES = new Set([
    "true",
    "yes",
    "y",
    "1",
    "acm",
    "ace",
    "member",
    "acm member",
    "ace member",
    "active",
    "verified",
    "paid",
]);

const MEMBER_FALSE_VALUES = new Set([
    "false",
    "no",
    "n",
    "0",
    "non-acm",
    "non acm",
    "non-ace",
    "non ace",
    "non-member",
    "non member",
    "guest",
    "outsider",
    "external",
]);

export const cleanMemberId = (value = "") => {
    const cleaned = String(value ?? "").trim().toUpperCase();
    if (!cleaned || PLACEHOLDER_IDS.has(cleaned)) {
        return "";
    }
    if (cleaned.startsWith("OFFLINE-") || cleaned.startsWith("OFFLINE ")) {
        return "";
    }
    return cleaned;
};

/**
 * Parse a scanned QR value and identify whether it came from an
 * ACM ID card verification URL (/verify/<id>), an emailed Check-In QR
 * (/checkin/scan/<token>), or a direct token/ID/email string.
 */
export const parseScannedQr = (rawValue = "") => {
    const raw = String(rawValue ?? "").trim();
    if (!raw) {
        return {
            raw: "",
            token: "",
            scanSource: "unknown",
        };
    }

    const extractSegment = (text, marker) => {
        const idx = text.indexOf(marker);
        if (idx === -1) return "";
        const after = text.slice(idx + marker.length);
        const segment = after.split("?")[0].split("#")[0].split("/")[0].trim();
        try {
            return decodeURIComponent(segment);
        } catch {
            return segment;
        }
    };

    if (raw.includes("/verify/")) {
        const token = extractSegment(raw, "/verify/");
        return {
            raw,
            token: token || raw,
            scanSource: "acm_card",
        };
    }

    if (raw.includes("/checkin/scan/")) {
        const token = extractSegment(raw, "/checkin/scan/");
        return {
            raw,
            token: token || raw,
            scanSource: "email_qr",
        };
    }

    return {
        raw,
        token: raw,
        scanSource: "direct",
    };
};

const extractMemberId = (doc = {}) => {
    const candidates = [
        doc.acmId,
        doc.acm_id,
        doc.ACM_ID,
        doc.aceId,
        doc.ace_id,
        doc.ACE_ID,
        doc.originalAceId,
        doc.membershipId,
        doc.membership_id,
        doc.memberId,
        doc.member_id,
    ];

    for (const candidate of candidates) {
        const cleaned = cleanMemberId(candidate);
        if (cleaned) return cleaned;
    }

    return "";
};

export const resolveIsMember = (doc = {}) => {
    const explicitCandidates = [
        doc.isAcmMember,
        doc.is_acm_member,
        doc.isMember,
        doc.is_member,
        doc.acmMember,
        doc.member,
        doc.memberStatus,
        doc.member_status,
        doc.membershipStatus,
        doc.membership_status,
        doc.memberType,
        doc.member_type,
    ];

    for (const candidate of explicitCandidates) {
        if (typeof candidate === "boolean") {
            return candidate;
        }
        if (candidate === null || candidate === undefined) continue;
        const normalized = String(candidate).trim().toLowerCase();
        if (!normalized) continue;
        if (MEMBER_TRUE_VALUES.has(normalized)) return true;
        if (MEMBER_FALSE_VALUES.has(normalized)) return false;
    }

    return Boolean(extractMemberId(doc));
};
