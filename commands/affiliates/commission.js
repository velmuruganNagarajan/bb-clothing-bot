import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import {
    listCommissions,
    updateCommissionStatus,
    approveEligibleCommissions,
} from '../../services/affiliateService.js';
import {
    COLORS,
    badge,
    inr,
    date,
    clip,
    rejectWrongChannel,
    replyError,
    paginationFooter,
} from '../../utils/affiliateHelpers.js';

const statusChoices = ['PENDING', 'APPROVED', 'PAID', 'CANCELLED'].map((s) => ({ name: s, value: s }));

function commissionEmbed(c, title, color) {
    return new EmbedBuilder()
        .setColor(color)
        .setTitle(title)
        .addFields(
            { name: 'Commission ID', value: String(c.id), inline: true },
            { name: 'Status', value: badge(c.status), inline: true },
            { name: 'Amount', value: inr(c.commissionAmount), inline: true },
            { name: 'Order', value: c.order ? `${c.order.orderNumber} (${c.order.status})` : `#${c.orderId}`, inline: false },
            { name: 'Order value (base)', value: inr(c.orderAmount), inline: true },
            { name: 'Affiliate ID', value: String(c.affiliateId), inline: true },
            { name: 'Payout', value: c.payoutId ? `#${c.payoutId}` : '—', inline: true }
        )
        .setTimestamp();
}

export default {
    data: new SlashCommandBuilder()
        .setName('affiliate-commission')
        .setDescription('Review and approve affiliate commissions')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .addSubcommand((sub) =>
            sub
                .setName('list')
                .setDescription('List commissions')
                .addStringOption((o) => o.setName('status').setDescription('Filter by status').addChoices(...statusChoices))
                .addIntegerOption((o) => o.setName('affiliate-id').setDescription('Filter by affiliate').setMinValue(1))
                .addIntegerOption((o) => o.setName('page').setDescription('Page (default 1)').setMinValue(1))
        )
        .addSubcommand((sub) =>
            sub
                .setName('approve')
                .setDescription('Approve one commission (order must be DELIVERED)')
                .addIntegerOption((o) => o.setName('id').setDescription('Commission ID').setRequired(true).setMinValue(1))
                .addStringOption((o) => o.setName('notes').setDescription('Notes').setMaxLength(500))
        )
        .addSubcommand((sub) =>
            sub
                .setName('cancel')
                .setDescription('Cancel one commission (not allowed once PAID)')
                .addIntegerOption((o) => o.setName('id').setDescription('Commission ID').setRequired(true).setMinValue(1))
                .addStringOption((o) => o.setName('notes').setDescription('Reason').setMaxLength(500))
        )
        .addSubcommand((sub) =>
            sub
                .setName('approve-eligible')
                .setDescription('Bulk-approve PENDING commissions on DELIVERED orders older than the return window')
                .addIntegerOption((o) => o.setName('affiliate-id').setDescription('Only this affiliate').setMinValue(1))
                .addIntegerOption((o) =>
                    o.setName('min-days').setDescription('Days since order (default 7)').setMinValue(0).setMaxValue(365)
                )
        ),

    async execute(interaction) {
        if (await rejectWrongChannel(interaction)) return;
        const sub = interaction.options.getSubcommand();
        const opt = interaction.options;

        await interaction.deferReply();

        try {
            if (sub === 'list') {
                const result = await listCommissions({
                    page: opt.getInteger('page') || 1,
                    limit: 15,
                    status: opt.getString('status'),
                    affiliateId: opt.getInteger('affiliate-id'),
                });
                const rows = result.data || [];
                const total = rows.reduce((sum, c) => sum + Number(c.commissionAmount || 0), 0);
                const embed = new EmbedBuilder()
                    .setColor(COLORS.info)
                    .setTitle('💰 Affiliate commissions')
                    .setDescription(
                        rows.length
                            ? clip(
                                  rows
                                      .map(
                                          (c) =>
                                              `**#${c.id}** ${badge(c.status)} ${inr(c.commissionAmount)} • ` +
                                              `\`${c.affiliate?.code ?? c.affiliateId}\` • ${c.order?.orderNumber ?? c.orderId} ` +
                                              `(${c.order?.status ?? '?'}) • ${date(c.createdAt)}`
                                      )
                                      .join('\n') + `\n\n**Total on this page:** ${inr(total)}`,
                                  4000
                              )
                            : 'No commissions found.'
                    )
                    .setFooter({ text: paginationFooter(result.pagination, interaction.user) })
                    .setTimestamp();
                return interaction.editReply({ embeds: [embed] });
            }

            if (sub === 'approve' || sub === 'cancel') {
                const commission = await updateCommissionStatus(opt.getInteger('id'), {
                    status: sub === 'approve' ? 'APPROVED' : 'CANCELLED',
                    notes: opt.getString('notes'),
                });
                const embed = commissionEmbed(
                    commission,
                    sub === 'approve' ? '✅ Commission approved' : '🚫 Commission cancelled',
                    sub === 'approve' ? COLORS.success : COLORS.danger
                ).setFooter({ text: `By ${interaction.user.tag}` });
                return interaction.editReply({ embeds: [embed] });
            }

            if (sub === 'approve-eligible') {
                const result = await approveEligibleCommissions({
                    affiliateId: opt.getInteger('affiliate-id'),
                    minDaysSinceOrder: opt.getInteger('min-days'),
                });
                const { approved, minDaysSinceOrder } = result.data || {};
                return interaction.editReply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor(approved ? COLORS.success : COLORS.info)
                            .setTitle('✅ Bulk approval done')
                            .setDescription(
                                `Approved **${approved ?? 0}** commission(s) on delivered orders at least **${minDaysSinceOrder}** day(s) old.`
                            )
                            .setFooter({ text: `By ${interaction.user.tag}` })
                            .setTimestamp(),
                    ],
                });
            }
        } catch (error) {
            return replyError(interaction, `affiliate-commission ${sub}`, error);
        }
    },
};
