import { 
    SlashCommandBuilder, 
    SlashCommandOptionsOnlyBuilder, 
    SlashCommandSubcommandsOnlyBuilder,
    ChatInputCommandInteraction, 
    AutocompleteInteraction 
} from "discord.js";

export interface Command {
    data: SlashCommandBuilder | SlashCommandOptionsOnlyBuilder | SlashCommandSubcommandsOnlyBuilder;
    execute(interaction: ChatInputCommandInteraction): Promise<void>;
    autocomplete?: (interaction: AutocompleteInteraction) => Promise<void>;
}
