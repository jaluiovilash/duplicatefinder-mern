import { v4 as uuidv4 } from "uuid";

// Normalize string: lowercase, remove punctuation, normalize spaces
function normalizeString(str) {
  if (!str) return "";
  return str
    .toLowerCase()
    .replace(/[^\w\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// Normalize phone: remove non-digits
function normalizePhone(phone) {
  if (!phone) return "";
  return phone.replace(/\D/g, "");
}

// Normalize DOB to YYYY-MM-DD
function normalizeDOB(dob) {
  if (!dob) return "";
  const date = new Date(dob);
  if (isNaN(date.getTime())) return "";
  return date.toISOString().split("T")[0];
}

// Simple Levenshtein distance for fuzzy matching
function levenshteinDistance(str1, str2) {
  const matrix = Array(str2.length + 1)
    .fill(null)
    .map(() => Array(str1.length + 1).fill(null));

  for (let i = 0; i <= str1.length; i++) matrix[0][i] = i;
  for (let j = 0; j <= str2.length; j++) matrix[j][0] = j;

  for (let j = 1; j <= str2.length; j++) {
    for (let i = 1; i <= str1.length; i++) {
      const cost = str1[i - 1] === str2[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1,
        matrix[j - 1][i] + 1,
        matrix[j - 1][i - 1] + cost
      );
    }
  }

  return matrix[str2.length][str1.length];
}

// Check if two strings are similar (threshold: 0.8)
function isSimilar(str1, str2, threshold = 0.8) {
  if (!str1 || !str2) return false;
  const maxLen = Math.max(str1.length, str2.length);
  if (maxLen === 0) return true;
  const distance = levenshteinDistance(str1, str2);
  const similarity = 1 - distance / maxLen;
  return similarity >= threshold;
}

// Group records by duplicate criteria
export function groupDuplicates(records) {
  const groups = new Map();
  const processedRecords = [];

  // First pass: assign normalized values
  records.forEach((record) => {
    record._normalized = {
      aadhar: record.aadhar || "",
      applicationNo: record.applicationNo || "",
      phone1: normalizePhone(record.phone1),
      dob: normalizeDOB(record.dob),
      name: normalizeString(record.name),
      email: (record.email || "").toLowerCase().trim(),
    };
  });

  // Second pass: group by criteria
  records.forEach((record, index) => {
    let groupId = null;
    const norm = record._normalized;

    // Priority 1: Exact Aadhar match
    if (norm.aadhar) {
      const key = `aadhar:${norm.aadhar}`;
      if (groups.has(key)) {
        groupId = groups.get(key);
      } else {
        // Check if any record already has this aadhar
        for (const [existingKey, existingGroupId] of groups.entries()) {
          if (
            existingKey.startsWith("aadhar:") &&
            existingKey.endsWith(norm.aadhar)
          ) {
            groupId = existingGroupId;
            break;
          }
        }
        if (!groupId) {
          groupId = uuidv4();
          groups.set(key, groupId);
        }
      }
    }

    // Priority 2: Exact Application ID match
    if (!groupId && norm.applicationNo) {
      const key = `appId:${norm.applicationNo}`;
      if (groups.has(key)) {
        groupId = groups.get(key);
      } else {
        groupId = uuidv4();
        groups.set(key, groupId);
      }
    }

    // Priority 3: Exact Phone1 match
    if (!groupId && norm.phone1) {
      const key = `phone:${norm.phone1}`;
      if (groups.has(key)) {
        groupId = groups.get(key);
      } else {
        groupId = uuidv4();
        groups.set(key, groupId);
      }
    }

    // Priority 4: DOB + Name fuzzy match
    if (!groupId && norm.dob && norm.name) {
      for (const [key, existingGroupId] of groups.entries()) {
        if (key.startsWith("dob:")) {
          const [, existingDob, existingName] = key.split(":");
          if (existingDob === norm.dob && isSimilar(existingName, norm.name)) {
            groupId = existingGroupId;
            break;
          }
        }
      }
      if (!groupId) {
        groupId = uuidv4();
        groups.set(`dob:${norm.dob}:${norm.name}`, groupId);
      }
    }

    // Priority 5: Email match
    if (!groupId && norm.email) {
      const key = `email:${norm.email}`;
      if (groups.has(key)) {
        groupId = groups.get(key);
      } else {
        groupId = uuidv4();
        groups.set(key, groupId);
      }
    }

    processedRecords.push({
      ...record,
      duplicateGroupId: groupId,
      potentialDuplicate: !!groupId,
    });
  });

  // Count group sizes and mark only groups with >1 member as duplicates
  const groupCounts = new Map();
  processedRecords.forEach((record) => {
    if (record.duplicateGroupId) {
      groupCounts.set(
        record.duplicateGroupId,
        (groupCounts.get(record.duplicateGroupId) || 0) + 1
      );
    }
  });

  // Update potentialDuplicate flag based on group size
  processedRecords.forEach((record) => {
    if (record.duplicateGroupId) {
      const groupSize = groupCounts.get(record.duplicateGroupId);
      record.potentialDuplicate = groupSize > 1;
      if (groupSize <= 1) {
        record.duplicateGroupId = null;
      }
    }
  });

  // Sort: duplicates first (grouped together), then by name
  processedRecords.sort((a, b) => {
    if (a.duplicateGroupId && b.duplicateGroupId) {
      if (a.duplicateGroupId === b.duplicateGroupId) {
        return (a.name || "").localeCompare(b.name || "");
      }
      return a.duplicateGroupId.localeCompare(b.duplicateGroupId);
    }
    if (a.duplicateGroupId) return -1;
    if (b.duplicateGroupId) return 1;
    return (a.name || "").localeCompare(b.name || "");
  });

  return processedRecords;
}
