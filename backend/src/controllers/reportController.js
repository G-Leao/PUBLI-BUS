import { asyncHandler } from "../utils/asyncHandler.js";
import { ok } from "../utils/apiResponse.js";
import * as service from "../services/reportService.js";

export const campaigns = asyncHandler(async (req, res) => {
  const data = await service.getCampaignReport(req.user, {
    startDate: req.query.startDate,
    endDate: req.query.endDate,
    campaignId: req.query.campaignId,
    advertiserId: req.query.advertiserId,
    busId: req.query.busId,
  });
  ok(res, data);
});

export const campaignDetail = asyncHandler(async (req, res) => {
  const data = await service.getCampaignReportById(req.params.id, req.user);
  ok(res, data);
});

export const proofOfPlay = asyncHandler(async (req, res) => {
  const data = await service.getProofOfPlay(req.user, {
    campaignId: req.query.campaignId,
    startDate: req.query.startDate,
    endDate: req.query.endDate,
    format: req.query.format,
  });
  if (data.csv) {
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="prova-de-exibicao.csv"',
    );
    return res.send(data.csv);
  }
  return ok(res, data);
});

export const advertiserReport = asyncHandler(async (req, res) => {
  const data = await service.getAdvertiserReport(req.params.id, req.user);
  ok(res, data);
});