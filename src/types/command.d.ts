import { 
    SlashCommandBuilder, 
    SlashCommandOptionsOnlyBuilder, 
    SlashCommandSubcommandsOnlyBuilder,
    ContextMenuCommandBuilder,
    ChatInputCommandInteraction, 
    AutocompleteInteraction  
} from "discord.js";

export interface Command {
    data: SlashCommandBuilder | SlashCommandOptionsOnlyBuilder | SlashCommandSubcommandsOnlyBuilder | ContextMenuCommandBuilder;
    execute(interaction: any): Promise<void>;
    autocomplete?: (interaction: AutocompleteInteraction) => Promise<void>;
}
