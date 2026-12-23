import { config } from 'dotenv';

config();

export const SITE_URL = process.env.SITE_URL || 'https://bigandbroz.com';

export const COLORS = {
    info: 0x0099ff,
    success: 0x00c853,
    warning: 0xff9900,
    danger: 0xe53935,
};

export const STATUS_EMOJI = {
    PENDING: '🟡',
    ACTIVE: '🟢',
    APPROVED: '🔵',
    PAID: '🟢',
    INACTIVE: '⚪',
    REJECTED: '🔴',
    CANCELLED: '🔴',
};

export const badge = (status) => `${STATUS_EMOJI[status] || '•'} ${status}`;

export const inr = (value) =>
    `₹${Number(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const date = (value) => (value ? new Date(value).toISOString().slice(0, 10) : '—');

export const rate = (affiliate) =>
    affiliate.commissionType === 'PERCENT'
        ? `${Number(affiliate.commissionValue)}%`
        : `${inr(affiliate.commissionValue)} / order`;

/** Embed field values are capped at 1024 chars. */
export const clip = (text, max = 1024) => (text.length > max ? `${text.slice(0, max - 15)}\n…(truncated)` : text);

export const formatPayoutDetails = (details) => {
    if (!details || typeof details !== 'object') return 'Not provided';
    const lines = [];
    if (details.upiId) lines.push(`UPI: ${details.upiId}`);
    if (details.accountNumber || details.ifsc) {
        lines.push(
            `Bank: ${details.accountHolderName || ''} ${details.accountNumber || ''} ${details.ifsc || ''} ${details.bankName || ''}`
                .replace(/\s+/g, ' ')
                .trim()
        );
    }
    if (details.panNumber) lines.push(`PAN: ${details.panNumber}`);
    return lines.join('\n') || 'Not provided';
};

/** Restricts affiliate commands to AFFILIATE_CHANNEL when it is set. Returns true if blocked. */
export async function rejectWrongChannel(interaction) {
    const channelId = process.env.AFFILIATE_CHANNEL;
    if (channelId && interaction.channelId !== channelId) {
        await interaction.reply({
            content: '❌ Affiliate commands can only be used in the designated affiliate channel.',
            ephemeral: true,
        });
        return true;
    }
    return false;
}

export async function replyError(interaction, commandName, error) {
    console.error(`Error in ${commandName}:`, error);
    const content = `❌ ${error.message}`.slice(0, 1900);
    if (interaction.deferred || interaction.replied) {
        await interaction.editReply({ content, embeds: [] });
    } else {
        await interaction.reply({ content, ephemeral: true });
    }
}

export const paginationFooter = (pagination, user) =>
    pagination
        ? `Page ${pagination.page}/${Math.max(1, pagination.pages)} • ${pagination.total} total • ${user.tag}`
        : user.tag;
