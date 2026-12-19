import { collection, doc, getDocFromServer, getDocsFromServer, query, where, writeBatch } from 'firebase/firestore';

const savedEnquiryId = /^[A-Za-z0-9_-]{1,128}$/;
const savedEnquiryQuoteId = /^eq_[a-f0-9]{64}$/;

const quoteIdForEnquiry = async (enquiryId, supplierUid, forwarderUid) => {
    if (typeof enquiryId !== 'string' || !savedEnquiryId.test(enquiryId) ||
        typeof supplierUid !== 'string' || !supplierUid ||
        typeof forwarderUid !== 'string' || !forwarderUid) {
        throw new Error('A saved enquiry and both participants are required.');
    }
    const input = new TextEncoder().encode(JSON.stringify(['melromin-supplier-share-v1', enquiryId, supplierUid, forwarderUid]));
    const digest = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', input));
    return 'eq_' + Array.from(digest, value => value.toString(16).padStart(2, '0')).join('');
};

// The caller supplies the app database. Emulator tests pass a loopback-only
// instance and never import application credentials.
export function createSupplierEnquirySharing(db) {
    const getSharedRecipientsForEnquiry = async (enquiryId, supplierUid, recipients) => {
        const owned = await getDocsFromServer(query(collection(db, 'Quotes'), where('SupplierId', '==', supplierUid)));
        const recipientsById = new Map(owned.docs.map(item => [item.id, item.data().forwarderId]));
        const legacyRecipients = new Set(owned.docs.filter(item => !savedEnquiryQuoteId.test(item.id))
            .map(item => item.data().forwarderId));
        const recipientIds = [...new Set(recipients.map(item => item.userId).filter(uid => typeof uid === 'string' && uid))];
        const linked = await Promise.all(recipientIds.map(async uid => ({
            uid, shared: recipientsById.get(await quoteIdForEnquiry(enquiryId, supplierUid, uid)) === uid,
        })));
        return {
            shared: linked.filter(row => row.shared).map(row => row.uid),
            unlinkedRecipients: linked.filter(row => !row.shared && legacyRecipients.has(row.uid)).map(row => row.uid),
        };
    };

    const sendDatastofrwd = async (forwarder, user, inquiery, enquiryId) => {
        if (!user?.uid || !forwarder?.userId) return 'failed';
        let quote;
        try {
            const quoteId = await quoteIdForEnquiry(enquiryId, user.uid, forwarder.userId);
            quote = doc(db, 'Quotes', quoteId);
            const batch = writeBatch(db);
            batch.set(quote, {
                ...inquiery,
                SupplierId: user.uid,
                forwarderId: forwarder.userId,
                forwarderName: forwarder.name,
            });
            batch.set(doc(db, 'quoteAccess', quoteId), {
                supplierUid: user.uid,
                forwarderUid: forwarder.userId,
            });
            await batch.commit();
            return 'shared';
        } catch {
            // Rules disallow updates to both documents. If another browser or an
            // earlier attempt created this immutable quote, confirm it from the
            // server before showing it as already shared. A missing/denied read
            // never counts as success (including when a stale directory entry fails).
            if (quote) {
                try {
                    const persisted = await getDocFromServer(quote);
                    const row = persisted.data();
                    if (persisted.exists() && row?.SupplierId === user.uid && row.forwarderId === forwarder.userId) {
                        return 'already-shared';
                    }
                } catch {}
            }
            return 'failed';
        }
    };
    return { getSharedRecipientsForEnquiry, sendDatastofrwd };
}
