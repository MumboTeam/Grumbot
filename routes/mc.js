const router = require("express").Router();
const { Op } = require("sequelize");
const { McCase, Member } = require("../models");

router.post("/", async (req, res) => {
  try {
    const { memberId, moderatorId, action, length, reason, notebookMsgId } =
      req.body;
    const newCase = await McCase.create({
      memberId,
      moderatorId,
      action,
      length,
      reason,
      notebookMsgId,
    });
    res.status(201).json(newCase);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.post("/whitelist", async (req, res) => {
  try {
    const { uuid } = req.body;

    if (!uuid) {
      return res.status(400).json({ error: "uuid is required" });
    }

    const member = await Member.findOne({
      where: {
        [Op.or]: [{ javaId: uuid }, { bedrockId: uuid }],
      },
    });

    if (member) {
      res.status(200).json({ recognized: true, spooncraft: member.spooncraft });
    } else {
      res.status(200).json({ recognized: false, spooncraft: false });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

module.exports = router;
