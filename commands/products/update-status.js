import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { config } from 'dotenv';
import { updateProductStatus } from '../../services/productService.js';

config();

export default {
    data: new SlashCommandBuilder()
        .setName('product-update-status')
        .setDescription('Update a product status to ACTIVE or INACTIVE')
        .addIntegerOption(option =>
            option
                .setName('product-id')
                .setDescription('The product ID to update')
                .setRequired(true)
                .setMinValue(1)
        )
        .addStringOption(option =>
            option
                .setName('status')
                .setDescription('New product status')
                .setRequired(true)
                .addChoices(
                    { name: 'ACTIVE', value: 'ACTIVE' },
                    { name: 'INACTIVE', value: 'INACTIVE' }
                )
        ),
    async execute(interaction) {
        const inventoryChannelId = process.env.INVENTORY_CHANNEL;
        if (inventoryChannelId && interaction.channelId !== inventoryChannelId) {
            return await interaction.reply({
                content: '❌ This command can only be used in the designated inventory channel.',
                ephemeral: true,
            });
        }

        await interaction.deferReply();

        try {
            const productId = interaction.options.getInteger('product-id');
            const status = interaction.options.getString('status');

            const product = await updateProductStatus(productId, status);

            const embed = new EmbedBuilder()
                .setColor(status === 'ACTIVE' ? 0x00FF00 : 0xFF9900)
                .setTitle('✅ Product Status Updated')
                .addFields(
                    { name: 'Product ID', value: String(product.id), inline: true },
                    { name: 'Name', value: product.name || 'N/A', inline: true },
                    { name: 'Status', value: product.status, inline: true }
                )
                .setTimestamp()
                .setFooter({ text: `Updated by ${interaction.user.tag}` });

            await interaction.editReply({ embeds: [embed] });
        } catch (error) {
            console.error('Error in product-update-status command:', error);
            await interaction.editReply({
                content: `❌ Error updating product status: ${error.message}`,
            });
        }
    },
};
