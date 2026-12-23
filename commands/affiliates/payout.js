import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import { createPayout, listPayouts, updatePayoutStatus } from '../../services/affiliateService.js';
import {
    COLORS,
    badge,
    inr,
    date,
    clip,
    formatPayoutDetails,
    rejectWrongChannel,
    replyError,
    paginationFooter,
} from '../../utils/affiliateHelpers.js';

const statusChoices = ['PENDING', 'PAID', 'CANCELLED'].map((s) => ({ name: s, value: s }));
const methodChoices = ['UPI', 'BANK', 'CASH', 'OTHER'].map((s) => ({ name: s, value: s }));

function payoutEmbed(payout, title, color) {
    const commissions = payout.commissions || [];
    const embed = new EmbedBuilder()
        .setColor(color)
        .setTitle(title)
        .addFields(
            { name: 'Payout ID', value: String(payout.id), inline: true },
            { name: 'Status', value: badge(payout.status), inline: true },
            { name: 'Amount', value: inr(payout.amount), inline: true },
            { name: 'Affiliate ID', value: String(payout.affiliateId), inline: true },
            { name: 'Method', value: payout.method || '—', inline: true },
            { name: 'Reference', value: payout.reference || '—', inline: true },
            { name: 'Paid on', value: date(payout.paidAt), inline: true }
        )
        .setTimestamp();

    if (commissions.length) {
        embed.addFields({
            name: `Commissions (${commissions.length})`,
            value: clip(
                commissions
                    .map((c) => `#${c.id} ${inr(c.commissionAmount)} • ${c.order?.orderNumber ?? c.orderId} ${badge(c.status)}`)
                    .join('\n')
            ),
        });
    }
    if (payout.notes) embed.addFields({ name: 'Notes', value: clip(payout.notes) });
    return embed;
}

const parseIds = (text) => {
    if (!text) return undefined;
    const ids = text
        .split(/[\s,]+/)
        .filter(Boolean)
        .map((v) => Number(v));
    if (ids.some((n) => !Number.isInteger(n) || n <= 0)) {
        throw new Error('commission-ids must be a comma-separated list of numbers, e.g. 5,6,9');
    }
    return ids;
};

export default {
    data: new SlashCommandBuilder()
        .setName('affiliate-payout')
        .setDescription('Create and settle affiliate payouts')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .addSubcommand((sub) =>
            sub
                .setName('create')
                .setDescription("Bundle an affiliate's APPROVED unpaid commissions into a payout")
                .addIntegerOption((o) => o.setName('affiliate-id').setDescription('Affiliate ID').setRequired(true).setMinValue(1))
                .addStringOption((o) => o.setName('method').setDescription('Payment method').addChoices(...methodChoices))
                .addStringOption((o) =>
                    o.setName('commission-ids').setDescription('Only these commission IDs, e.g. 5,6,9 (default: all approved)')
                )
                .addStringOption((o) => o.setName('notes').setDescription('Notes').setMaxLength(500))
        )
        .addSubcommand((sub) =>
            sub
                .setName('list')
                .setDescription('List payouts (shows UPI/bank details)')
                .addStringOption((o) => o.setName('status').setDescription('Filter by status').addChoices(...statusChoices))
                .addIntegerOption((o) => o.setName('affiliate-id').setDescription('Filter by affiliate').setMinValue(1))
                .addIntegerOption((o) => o.setName('page').setDescription('Page (default 1)').setMinValue(1))
        )
        .addSubcommand((sub) =>
            sub
                .setName('paid')
                .setDescription('Mark a payout as PAID (its commissions become PAID)')
                .addIntegerOption((o) => o.setName('id').setDescription('Payout ID').setRequired(true).setMinValue(1))
                .addStringOption((o) => o.setName('reference').setDescription('UTR / transaction reference').setMaxLength(255))
                .addStringOption((o) => o.setName('method').setDescription('Payment method').addChoices(...methodChoices))
                .addStringOption((o) => o.setName('notes').setDescription('Notes').setMaxLength(500))
        )
        .addSubcommand((sub) =>
            sub
                .setName('cancel')
                .setDescription('Cancel a PENDING payout (commissions go back to APPROVED)')
                .addIntegerOption((o) => o.setName('id').setDescription('Payout ID').setRequired(true).setMinValue(1))
                .addStringOption((o) => o.setName('notes').setDescription('Reason').setMaxLength(500))
        ),

    async execute(interaction) {
        if (await rejectWrongChannel(interaction)) return;
        const sub = interaction.options.getSubcommand();
        const opt = interaction.options;

        await interaction.deferReply();

        try {
            if (sub === 'create') {
                const payout = await createPayout(opt.getInteger('affiliate-id'), {
                    method: opt.getString('method'),
                    notes: opt.getString('notes'),
                    commissionIds: parseIds(opt.getString('commission-ids')),
                });
                return interaction.editReply({
                    embeds: [
                        payoutEmbed(payout, '🧾 Payout created (PENDING)', COLORS.warning).setFooter({
                            text: `Pay the affiliate, then run /affiliate-payout paid id:${payout.id} • ${interaction.user.tag}`,
                        }),
                    ],
                });
            }

            if (sub === 'list') {
                const result = await listPayouts({
                    page: opt.getInteger('page') || 1,
                    limit: 10,
                    status: opt.getString('status'),
                    affiliateId: opt.getInteger('affiliate-id'),
                });
                const rows = result.data || [];
                const embed = new EmbedBuilder()
                    .setColor(COLORS.info)
                    .setTitle('🧾 Affiliate payouts')
                    .setFooter({ text: paginationFooter(result.pagination, interaction.user) })
                    .setTimestamp();
                embed.setDescription(
                    rows.length
                        ? clip(
                              rows
                                  .map(
                                      (p) =>
                                          `**#${p.id}** ${badge(p.status)} **${inr(p.amount)}** • \`${p.affiliate?.code ?? p.affiliateId}\` ` +
                                          `${p.affiliate?.name ?? ''} • ${p._count?.commissions ?? 0} order(s) • ${date(p.createdAt)}` +
                                          (p.status === 'PENDING'
                                              ? `\n  ↳ ${formatPayoutDetails(p.affiliate?.payoutDetails).replace(/\n/g, ' | ')}`
                                              : p.reference
                                                ? `\n  ↳ Ref: ${p.reference}`
                                                : '')
                                  )
                                  .join('\n'),
                              4000
                          )
                        : 'No payouts found.'
                );
                return interaction.editReply({ embeds: [embed] });
            }

            if (sub === 'paid' || sub === 'cancel') {
                const payout = await updatePayoutStatus(opt.getInteger('id'), {
                    status: sub === 'paid' ? 'PAID' : 'CANCELLED',
                    reference: opt.getString('reference'),
                    method: opt.getString('method'),
                    notes: opt.getString('notes'),
                });
                return interaction.editReply({
                    embeds: [
                        payoutEmbed(
                            payout,
                            sub === 'paid' ? '✅ Payout marked PAID' : '🚫 Payout cancelled',
                            sub === 'paid' ? COLORS.success : COLORS.danger
                        ).setFooter({ text: `By ${interaction.user.tag}` }),
                    ],
                });
            }
        } catch (error) {
            return replyError(interaction, `affiliate-payout ${sub}`, error);
        }
    },
};
