import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import {
    listAffiliates,
    getAffiliate,
    createAffiliate,
    updateAffiliate,
} from '../../services/affiliateService.js';
import {
    SITE_URL,
    COLORS,
    badge,
    inr,
    date,
    rate,
    clip,
    formatPayoutDetails,
    rejectWrongChannel,
    replyError,
    paginationFooter,
} from '../../utils/affiliateHelpers.js';

const AFFILIATE_STATUSES = ['PENDING', 'ACTIVE', 'INACTIVE', 'REJECTED'];
const statusChoices = AFFILIATE_STATUSES.map((s) => ({ name: s, value: s }));
const typeChoices = [
    { name: 'PERCENT (% of order)', value: 'PERCENT' },
    { name: 'FLAT (₹ per order)', value: 'FLAT' },
];

function affiliateEmbed(affiliate, title, color = COLORS.info) {
    const embed = new EmbedBuilder()
        .setColor(color)
        .setTitle(title)
        .addFields(
            { name: 'ID', value: String(affiliate.id), inline: true },
            { name: 'Code', value: `\`${affiliate.code}\``, inline: true },
            { name: 'Status', value: badge(affiliate.status), inline: true },
            { name: 'Name', value: affiliate.name || '—', inline: true },
            { name: 'Email', value: affiliate.email || '—', inline: true },
            { name: 'Phone', value: affiliate.phone || '—', inline: true },
            { name: 'Commission', value: rate(affiliate), inline: true },
            { name: 'User account', value: affiliate.userId ? `#${affiliate.userId}` : 'Not linked', inline: true },
            { name: 'Created', value: date(affiliate.createdAt), inline: true },
            { name: 'Referral link', value: `${SITE_URL}/?ref=${encodeURIComponent(affiliate.code)}`, inline: false },
            { name: 'Payout details', value: clip(formatPayoutDetails(affiliate.payoutDetails)), inline: false }
        )
        .setTimestamp();

    if (affiliate.stats) {
        const s = affiliate.stats;
        embed.addFields(
            { name: 'Clicks', value: String(s.clicks), inline: true },
            { name: 'Orders', value: `${s.orders} (${s.conversionRate}%)`, inline: true },
            { name: 'Sales', value: inr(s.totalSales), inline: true },
            { name: 'Pending', value: inr(s.pendingCommission), inline: true },
            { name: 'Approved (unpaid)', value: inr(s.approvedCommission), inline: true },
            { name: 'Paid', value: inr(s.paidCommission), inline: true }
        );
    }
    if (affiliate.notes) embed.addFields({ name: 'Notes', value: clip(affiliate.notes), inline: false });
    return embed;
}

export default {
    data: new SlashCommandBuilder()
        .setName('affiliate')
        .setDescription('Manage affiliates')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .addSubcommand((sub) =>
            sub
                .setName('list')
                .setDescription('List affiliates')
                .addStringOption((o) => o.setName('status').setDescription('Filter by status').addChoices(...statusChoices))
                .addStringOption((o) => o.setName('search').setDescription('Name, email or code'))
                .addIntegerOption((o) => o.setName('page').setDescription('Page (default 1)').setMinValue(1))
        )
        .addSubcommand((sub) =>
            sub
                .setName('get')
                .setDescription('Show an affiliate with stats')
                .addIntegerOption((o) => o.setName('id').setDescription('Affiliate ID').setRequired(true).setMinValue(1))
        )
        .addSubcommand((sub) =>
            sub
                .setName('create')
                .setDescription('Create an affiliate (give user-id OR name + email)')
                .addStringOption((o) =>
                    o.setName('commission-type').setDescription('PERCENT or FLAT').setRequired(true).addChoices(...typeChoices)
                )
                .addNumberOption((o) =>
                    o.setName('commission-value').setDescription('e.g. 10 (%) or 100 (₹)').setRequired(true).setMinValue(0.01)
                )
                .addStringOption((o) => o.setName('name').setDescription('Affiliate name').setMaxLength(150))
                .addStringOption((o) => o.setName('email').setDescription('Affiliate email').setMaxLength(255))
                .addIntegerOption((o) =>
                    o.setName('user-id').setDescription('Link to an existing website user').setMinValue(1)
                )
                .addStringOption((o) =>
                    o.setName('code').setDescription('Referral code (auto-generated if empty)').setMinLength(3).setMaxLength(50)
                )
                .addStringOption((o) => o.setName('phone').setDescription('Phone').setMaxLength(20))
                .addStringOption((o) => o.setName('upi-id').setDescription('UPI ID for payouts').setMaxLength(100))
                .addStringOption((o) =>
                    o.setName('status').setDescription('Default ACTIVE').addChoices(...statusChoices)
                )
                .addStringOption((o) => o.setName('notes').setDescription('Internal notes').setMaxLength(1000))
        )
        .addSubcommand((sub) =>
            sub
                .setName('update')
                .setDescription('Update an affiliate (only the fields you fill are changed)')
                .addIntegerOption((o) => o.setName('id').setDescription('Affiliate ID').setRequired(true).setMinValue(1))
                .addStringOption((o) => o.setName('status').setDescription('New status').addChoices(...statusChoices))
                .addStringOption((o) => o.setName('commission-type').setDescription('PERCENT or FLAT').addChoices(...typeChoices))
                .addNumberOption((o) => o.setName('commission-value').setDescription('New value').setMinValue(0.01))
                .addStringOption((o) => o.setName('code').setDescription('New referral code').setMinLength(3).setMaxLength(50))
                .addStringOption((o) => o.setName('name').setDescription('Name').setMaxLength(150))
                .addStringOption((o) => o.setName('email').setDescription('Email').setMaxLength(255))
                .addStringOption((o) => o.setName('phone').setDescription('Phone').setMaxLength(20))
                .addStringOption((o) => o.setName('notes').setDescription('Internal notes').setMaxLength(1000))
        )
        .addSubcommand((sub) =>
            sub
                .setName('approve')
                .setDescription('Approve an application (sets status ACTIVE)')
                .addIntegerOption((o) => o.setName('id').setDescription('Affiliate ID').setRequired(true).setMinValue(1))
                .addNumberOption((o) =>
                    o.setName('commission-value').setDescription('Optionally change the commission value').setMinValue(0.01)
                )
        )
        .addSubcommand((sub) =>
            sub
                .setName('reject')
                .setDescription('Reject an application (sets status REJECTED)')
                .addIntegerOption((o) => o.setName('id').setDescription('Affiliate ID').setRequired(true).setMinValue(1))
                .addStringOption((o) => o.setName('notes').setDescription('Reason (internal)').setMaxLength(1000))
        ),

    async execute(interaction) {
        if (await rejectWrongChannel(interaction)) return;
        const sub = interaction.options.getSubcommand();
        const opt = interaction.options;

        await interaction.deferReply();

        try {
            if (sub === 'list') {
                const page = opt.getInteger('page') || 1;
                const result = await listAffiliates({
                    page,
                    limit: 15,
                    status: opt.getString('status'),
                    search: opt.getString('search'),
                });
                const rows = result.data || [];
                const embed = new EmbedBuilder()
                    .setColor(COLORS.info)
                    .setTitle('🤝 Affiliates')
                    .setFooter({ text: paginationFooter(result.pagination, interaction.user) })
                    .setTimestamp();
                embed.setDescription(
                    rows.length
                        ? clip(
                              rows
                                  .map(
                                      (a) =>
                                          `**#${a.id}** \`${a.code}\` ${badge(a.status)} — ${a.name} (${a.email}) • ${rate(a)} • ` +
                                          `${a._count?.clicks ?? 0} clicks / ${a._count?.commissions ?? 0} orders`
                                  )
                                  .join('\n'),
                              4000
                          )
                        : 'No affiliates found.'
                );
                return interaction.editReply({ embeds: [embed] });
            }

            if (sub === 'get') {
                const affiliate = await getAffiliate(opt.getInteger('id'));
                return interaction.editReply({ embeds: [affiliateEmbed(affiliate, `🤝 Affiliate #${affiliate.id}`)] });
            }

            if (sub === 'create') {
                const userId = opt.getInteger('user-id');
                const name = opt.getString('name');
                const email = opt.getString('email');
                if (!userId && (!name || !email)) {
                    return interaction.editReply('❌ Provide either `user-id`, or both `name` and `email`.');
                }
                const upiId = opt.getString('upi-id');
                const affiliate = await createAffiliate({
                    userId,
                    name,
                    email,
                    phone: opt.getString('phone'),
                    code: opt.getString('code'),
                    commissionType: opt.getString('commission-type'),
                    commissionValue: opt.getNumber('commission-value'),
                    status: opt.getString('status'),
                    notes: opt.getString('notes'),
                    payoutDetails: upiId ? { upiId } : undefined,
                });
                return interaction.editReply({
                    embeds: [
                        affiliateEmbed(affiliate, '✅ Affiliate created', COLORS.success).setFooter({
                            text: `Created by ${interaction.user.tag}`,
                        }),
                    ],
                });
            }

            if (sub === 'update' || sub === 'approve' || sub === 'reject') {
                const id = opt.getInteger('id');
                const body =
                    sub === 'approve'
                        ? { status: 'ACTIVE', commissionValue: opt.getNumber('commission-value') }
                        : sub === 'reject'
                          ? { status: 'REJECTED', notes: opt.getString('notes') }
                          : {
                                status: opt.getString('status'),
                                commissionType: opt.getString('commission-type'),
                                commissionValue: opt.getNumber('commission-value'),
                                code: opt.getString('code'),
                                name: opt.getString('name'),
                                email: opt.getString('email'),
                                phone: opt.getString('phone'),
                                notes: opt.getString('notes'),
                            };

                if (sub === 'update' && Object.values(body).every((v) => v === null || v === undefined)) {
                    return interaction.editReply('❌ Nothing to update — fill at least one field.');
                }

                const affiliate = await updateAffiliate(id, body);
                const title =
                    sub === 'approve' ? '✅ Affiliate approved' : sub === 'reject' ? '🚫 Affiliate rejected' : '✏️ Affiliate updated';
                const color = sub === 'reject' ? COLORS.danger : COLORS.success;
                return interaction.editReply({
                    embeds: [affiliateEmbed(affiliate, title, color).setFooter({ text: `By ${interaction.user.tag}` })],
                });
            }
        } catch (error) {
            return replyError(interaction, `affiliate ${sub}`, error);
        }
    },
};
