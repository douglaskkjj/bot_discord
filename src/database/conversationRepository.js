
import db from './database.js';

// Busca as últimas mensagens de um usuário em um servidor.
export function getConversationHistory(guildId, userId, limit = 4) {
  const statement = db.prepare(`
    SELECT role, content
    FROM conversation_messages
    WHERE guild_id = ? AND user_id = ?
    ORDER BY id DESC
    LIMIT ?
  `);

  return statement.all(guildId, userId, limit).reverse();
}

// Salva uma mensagem no banco.
export function saveMessage(guildId, userId, role, content) {
  const statement = db.prepare(`
    INSERT INTO conversation_messages
    (guild_id, user_id, role, content)
    VALUES (?, ?, ?, ?)
  `);

  statement.run(guildId, userId, role, content);
}

// Remove mensagens antigas, mantendo apenas as mais recentes.
export function cleanOldMessages(guildId, userId, limit = 20) {
  const statement = db.prepare(`
    DELETE FROM conversation_messages
    WHERE guild_id = ? AND user_id = ?
    AND id NOT IN (
      SELECT id
      FROM conversation_messages
      WHERE guild_id = ? AND user_id = ?
      ORDER BY id DESC
      LIMIT ?
    )
  `);

  statement.run(guildId, userId, guildId, userId, limit);
}


export function deleteConversationHistory(guildId, userId) {
  const statement = db.prepare(`
    DELETE FROM conversation_messages
    WHERE guild_id = ? AND user_id = ?
  `);

  const result = statement.run(guildId, userId);

  return result.changes;
}

