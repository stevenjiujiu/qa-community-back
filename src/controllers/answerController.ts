import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { AnswerModel } from '../models/Answer';
import { QuestionModel } from '../models/Question';
import { UserModel } from '../models/User';

export const AnswerController = {
  async create(req: AuthRequest, res: Response): Promise<void> {
    try {
      const questionId = parseInt(req.params.questionId as string);
      const { content } = req.body;

      if (!content) {
        res.status(400).json({ message: '回答内容不能为空' });
        return;
      }

      const question = await QuestionModel.findById(questionId);
      if (!question) {
        res.status(404).json({ message: '问题不存在' });
        return;
      }

      const answerId = await AnswerModel.create({
        content,
        question_id: questionId,
        author_id: req.userId!,
      });

      await QuestionModel.updateAnswersCount(questionId);
      await UserModel.updatePoints(req.userId!, 10);

      res.status(201).json({
        message: '回答发布成功',
        answerId,
      });
    } catch (error) {
      console.error('创建回答错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async getByQuestionId(req: AuthRequest, res: Response): Promise<void> {
    try {
      const questionId = parseInt(req.params.questionId as string);
      const sortBy = (req.query.sort as string) || 'votes';

      const answers = await AnswerModel.findByQuestionId(questionId, sortBy, req.userId);

      res.json({ answers });
    } catch (error) {
      console.error('获取回答列表错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async accept(req: AuthRequest, res: Response): Promise<void> {
    try {
      const questionId = parseInt(req.params.questionId as string);
      const answerId = parseInt(req.params.id as string);

      const answer = await AnswerModel.findById(answerId);
      if (!answer) {
        res.status(404).json({ message: '回答不存在' });
        return;
      }

      if (answer.question_id !== questionId) {
        res.status(400).json({ message: '该回答不属于此问题' });
        return;
      }

      const question = await QuestionModel.findByIdBasic(questionId);
      if (!question) {
        res.status(404).json({ message: '问题不存在' });
        return;
      }

      if (question.author_id !== req.userId) {
        res.status(403).json({ message: '只有提问者才能采纳答案' });
        return;
      }

      if (question.is_solved) {
        res.status(400).json({ message: '该问题已采纳过答案' });
        return;
      }

      await AnswerModel.accept(answerId);
      await QuestionModel.markSolved(questionId);
      await UserModel.updatePoints(answer.author_id, 30);
      await UserModel.updatePoints(req.userId!, 2);

      const updatedQuestion = await QuestionModel.findByIdBasic(questionId);
      const updatedAnswer = await AnswerModel.findById(answerId);

      res.json({
        message: '采纳成功',
        question: updatedQuestion,
        answer: updatedAnswer,
      });
    } catch (error) {
      console.error('采纳答案错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },
};
