import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { AskAiAssistantDto, SendDirectMessageDto } from './chat.dto.js';

describe('chat DTO', () => {
  it('tin nhắn chỉ có khoảng trắng bị từ chối', async () => {
    const dto = plainToInstance(SendDirectMessageDto, { content: '   \n ' });
    const errors = await validate(dto);
    expect(errors[0].constraints).toHaveProperty('isNotEmpty');
  });

  it('cắt khoảng trắng hai đầu của tin nhắn và câu hỏi', async () => {
    const message = plainToInstance(SendDirectMessageDto, {
      content: '  Chào quán  ',
    });
    const prompt = plainToInstance(AskAiAssistantDto, {
      prompt: ' quán Tây Hồ ',
    });
    expect(await validate(message)).toHaveLength(0);
    expect(message.content).toBe('Chào quán');
    expect(prompt.prompt).toBe('quán Tây Hồ');
  });

  it('câu hỏi AI chỉ có khoảng trắng bị từ chối', async () => {
    const errors = await validate(
      plainToInstance(AskAiAssistantDto, { prompt: '    ' }),
    );
    expect(errors[0].constraints).toHaveProperty('isNotEmpty');
  });
});
