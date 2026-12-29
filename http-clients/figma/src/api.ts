import {
  Body,
  HttpClient,
  RequestTransformer,
  ResponseHandler,
  UrlTransformer,
} from "@zemd/http-client";

import type {
  CreateFolderResponse,
  DeleteCommentPathParams,
  DeleteCommentReactionPathParams,
  DeleteCommentReactionQueryParams,
  DeleteCommentReactionResponse,
  DeleteCommentResponse,
  DeleteDevResourcePathParams,
  DeleteDevResourceResponse,
  DeleteWebhookPathParams,
  DeleteWebhookResponse,
  GetActivityLogsQueryParams,
  GetActivityLogsResponse,
  GetAiUsageDailyQueryParams,
  GetAiUsageDailyResponse,
  GetCommentReactionsPathParams,
  GetCommentReactionsQueryParams,
  GetCommentReactionsResponse,
  GetCommentsPathParams,
  GetCommentsQueryParams,
  GetCommentsResponse,
  GetComponentPathParams,
  GetComponentResponse,
  GetComponentSetPathParams,
  GetComponentSetResponse,
  GetDeveloperLogsRequestBody,
  GetDevResourcesPathParams,
  GetDevResourcesQueryParams,
  GetDevResourcesResponse,
  GetFileComponentSetsPathParams,
  GetFileComponentSetsResponse,
  GetFileComponentsPathParams,
  GetFileComponentsResponse,
  GetFileMetaPathParams,
  GetFileMetaResponse,
  GetFileNodesPathParams,
  GetFileNodesQueryParams,
  GetFileNodesResponse,
  GetFilePathParams,
  GetFileQueryParams,
  GetFileResponse,
  GetFileStylesPathParams,
  GetFileStylesResponse,
  GetFileVersionsPathParams,
  GetFileVersionsQueryParams,
  GetFileVersionsResponse,
  GetFolderFilesPathParams,
  GetFolderFilesQueryParams,
  GetFolderFilesResponse,
  GetFolderFoldersPathParams,
  GetFolderFoldersResponse,
  GetFolderMetaPathParams,
  GetFolderMetaResponse,
  GetImageFillsPathParams,
  GetImageFillsResponse,
  GetImagesPathParams,
  GetImagesQueryParams,
  GetImagesResponse,
  GetLibraryAnalyticsComponentActionsPathParams,
  GetLibraryAnalyticsComponentActionsQueryParams,
  GetLibraryAnalyticsComponentActionsResponse,
  GetLibraryAnalyticsComponentUsagesPathParams,
  GetLibraryAnalyticsComponentUsagesQueryParams,
  GetLibraryAnalyticsComponentUsagesResponse,
  GetLibraryAnalyticsStyleActionsPathParams,
  GetLibraryAnalyticsStyleActionsQueryParams,
  GetLibraryAnalyticsStyleActionsResponse,
  GetLibraryAnalyticsStyleUsagesPathParams,
  GetLibraryAnalyticsStyleUsagesQueryParams,
  GetLibraryAnalyticsStyleUsagesResponse,
  GetLibraryAnalyticsVariableActionsPathParams,
  GetLibraryAnalyticsVariableActionsQueryParams,
  GetLibraryAnalyticsVariableActionsResponse,
  GetLibraryAnalyticsVariableUsagesPathParams,
  GetLibraryAnalyticsVariableUsagesQueryParams,
  GetLibraryAnalyticsVariableUsagesResponse,
  GetLocalVariablesPathParams,
  GetLocalVariablesResponse,
  GetMeResponse,
  GetOEmbedQueryParams,
  GetOEmbedResponse,
  GetPaymentsQueryParams,
  GetPaymentsResponse,
  GetProjectFilesPathParams,
  GetProjectFilesQueryParams,
  GetProjectFilesResponse,
  GetProjectMetaPathParams,
  GetProjectMetaResponse,
  GetPublishedVariablesPathParams,
  GetPublishedVariablesResponse,
  GetStylePathParams,
  GetStyleResponse,
  GetTeamComponentSetsPathParams,
  GetTeamComponentSetsQueryParams,
  GetTeamComponentSetsResponse,
  GetTeamComponentsPathParams,
  GetTeamComponentsQueryParams,
  GetTeamComponentsResponse,
  GetTeamFoldersPathParams,
  GetTeamFoldersResponse,
  GetTeamPathParams,
  GetTeamProjectsPathParams,
  GetTeamProjectsResponse,
  GetTeamStylesPathParams,
  GetTeamStylesQueryParams,
  GetTeamStylesResponse,
  GetTeamWebhooksPathParams,
  GetTeamWebhooksResponse,
  GetWebhookPathParams,
  GetWebhookRequestsPathParams,
  GetWebhookRequestsResponse,
  GetWebhookResponse,
  GetWebhooksQueryParams,
  GetWebhooksResponse,
  InviteTeamMembersResponse,
  PostCommentPathParams,
  PostCommentReactionPathParams,
  PostCommentReactionRequestBody,
  PostCommentReactionResponse,
  PostCommentRequestBody,
  PostCommentResponse,
  PostDeveloperLogsResponse,
  PostDevResourcesRequestBody,
  PostDevResourcesResponse,
  PostFileDuplicatePathParams,
  PostFileDuplicateRequestBody,
  PostFileDuplicateResponse,
  PostTeamFolderPathParams,
  PostTeamFolderRequestBody,
  PostTeamInvitesPathParams,
  PostTeamInvitesRequestBody,
  PostTeamRequestBody,
  PostVariablesPathParams,
  PostVariablesRequestBody,
  PostVariablesResponse,
  PostWebhookRequestBody,
  PostWebhookResponse,
  PutDevResourcesRequestBody,
  PutDevResourcesResponse,
  PutWebhookPathParams,
  PutWebhookRequestBody,
  PutWebhookResponse,
  TeamResponse,
} from "@figma/rest-api-spec";

export const figma = (initialTransformers: HttpClient.Transformer[]) => {
  const api = HttpClient.make([
    UrlTransformer.baseUrl("https://api.figma.com"),
    RequestTransformer.jsonContentType(),
    ...initialTransformers,
  ]);
  const request = async <T>(url: string, transformers: HttpClient.Transformer[]): Promise<T> => {
    const handler = ResponseHandler.match({ "2xx": Body.json<T>() });
    const { data } = await ResponseHandler.bind(HttpClient.make(transformers, api), handler)(url);
    return data;
  };
  return {
    v1: {
      files: {
        getFile: async (fileKey: GetFilePathParams["file_key"], options?: GetFileQueryParams) => {
          const transformers = [RequestTransformer.setMethod("GET")];
          if (options) {
            transformers.push(UrlTransformer.appendQuery(options));
          }
          return request<GetFileResponse>(
            `/v1/files/${UrlTransformer.encodePathSegment(fileKey)}`,
            transformers,
          );
        },
        getFileNodes: async (
          fileKey: GetFileNodesPathParams["file_key"],
          options: GetFileNodesQueryParams,
        ) => {
          return request<GetFileNodesResponse>(
            `/v1/files/${UrlTransformer.encodePathSegment(fileKey)}/nodes`,
            [RequestTransformer.setMethod("GET"), UrlTransformer.appendQuery(options)],
          );
        },
        getImageFills: async (fileKey: GetImageFillsPathParams["file_key"]) => {
          return request<GetImageFillsResponse>(
            `/v1/files/${UrlTransformer.encodePathSegment(fileKey)}/images`,
            [RequestTransformer.setMethod("GET")],
          );
        },
        getFileMeta: async (fileKey: GetFileMetaPathParams["file_key"]) => {
          return request<GetFileMetaResponse>(
            `/v1/files/${UrlTransformer.encodePathSegment(fileKey)}/meta`,
            [RequestTransformer.setMethod("GET")],
          );
        },
        postFileDuplicate: async (
          fileKey: PostFileDuplicatePathParams["file_key"],
          obj: PostFileDuplicateRequestBody,
        ) => {
          return request<PostFileDuplicateResponse>(
            `/v1/files/${UrlTransformer.encodePathSegment(fileKey)}/duplicate`,
            [RequestTransformer.setMethod("POST"), RequestTransformer.setBody(JSON.stringify(obj))],
          );
        },
        getFileVersions: async (
          fileKey: GetFileVersionsPathParams["file_key"],
          options?: GetFileVersionsQueryParams,
        ) => {
          const transformers = [RequestTransformer.setMethod("GET")];
          if (options) {
            transformers.push(UrlTransformer.appendQuery(options));
          }
          return request<GetFileVersionsResponse>(
            `/v1/files/${UrlTransformer.encodePathSegment(fileKey)}/versions`,
            transformers,
          );
        },
        getComments: async (
          fileKey: GetCommentsPathParams["file_key"],
          options?: GetCommentsQueryParams,
        ) => {
          const transformers = [RequestTransformer.setMethod("GET")];
          if (options) {
            transformers.push(UrlTransformer.appendQuery(options));
          }
          return request<GetCommentsResponse>(
            `/v1/files/${UrlTransformer.encodePathSegment(fileKey)}/comments`,
            transformers,
          );
        },
        postComment: async (
          fileKey: PostCommentPathParams["file_key"],
          obj: PostCommentRequestBody,
        ) => {
          return request<PostCommentResponse>(
            `/v1/files/${UrlTransformer.encodePathSegment(fileKey)}/comments`,
            [RequestTransformer.setMethod("POST"), RequestTransformer.setBody(JSON.stringify(obj))],
          );
        },
        deleteComment: async (
          fileKey: DeleteCommentPathParams["file_key"],
          commentId: DeleteCommentPathParams["comment_id"],
        ) => {
          return request<DeleteCommentResponse>(
            `/v1/files/${UrlTransformer.encodePathSegment(fileKey)}/comments/${UrlTransformer.encodePathSegment(commentId)}`,
            [RequestTransformer.setMethod("DELETE")],
          );
        },
        getCommentReactions: async (
          fileKey: GetCommentReactionsPathParams["file_key"],
          commentId: GetCommentReactionsPathParams["comment_id"],
          options?: GetCommentReactionsQueryParams,
        ) => {
          const transformers = [RequestTransformer.setMethod("GET")];
          if (options) {
            transformers.push(UrlTransformer.appendQuery(options));
          }
          return request<GetCommentReactionsResponse>(
            `/v1/files/${UrlTransformer.encodePathSegment(fileKey)}/comments/${UrlTransformer.encodePathSegment(commentId)}/reactions`,
            transformers,
          );
        },
        postCommentReaction: async (
          fileKey: PostCommentReactionPathParams["file_key"],
          commentId: PostCommentReactionPathParams["comment_id"],
          obj: PostCommentReactionRequestBody,
        ) => {
          return request<PostCommentReactionResponse>(
            `/v1/files/${UrlTransformer.encodePathSegment(fileKey)}/comments/${UrlTransformer.encodePathSegment(commentId)}/reactions`,
            [RequestTransformer.setMethod("POST"), RequestTransformer.setBody(JSON.stringify(obj))],
          );
        },
        deleteCommentReaction: async (
          fileKey: DeleteCommentReactionPathParams["file_key"],
          commentId: DeleteCommentReactionPathParams["comment_id"],
          options: DeleteCommentReactionQueryParams,
        ) => {
          return request<DeleteCommentReactionResponse>(
            `/v1/files/${UrlTransformer.encodePathSegment(fileKey)}/comments/${UrlTransformer.encodePathSegment(commentId)}/reactions`,
            [RequestTransformer.setMethod("DELETE"), UrlTransformer.appendQuery(options)],
          );
        },
        getFileComponents: async (fileKey: GetFileComponentsPathParams["file_key"]) => {
          return request<GetFileComponentsResponse>(
            `/v1/files/${UrlTransformer.encodePathSegment(fileKey)}/components`,
            [RequestTransformer.setMethod("GET")],
          );
        },
        getFileComponentSets: async (fileKey: GetFileComponentSetsPathParams["file_key"]) => {
          return request<GetFileComponentSetsResponse>(
            `/v1/files/${UrlTransformer.encodePathSegment(fileKey)}/component_sets`,
            [RequestTransformer.setMethod("GET")],
          );
        },
        getFileStyles: async (fileKey: GetFileStylesPathParams["file_key"]) => {
          return request<GetFileStylesResponse>(
            `/v1/files/${UrlTransformer.encodePathSegment(fileKey)}/styles`,
            [RequestTransformer.setMethod("GET")],
          );
        },
        getLocalVariables: async (fileKey: GetLocalVariablesPathParams["file_key"]) => {
          return request<GetLocalVariablesResponse>(
            `/v1/files/${UrlTransformer.encodePathSegment(fileKey)}/variables/local`,
            [RequestTransformer.setMethod("GET")],
          );
        },
        getPublishedVariables: async (fileKey: GetPublishedVariablesPathParams["file_key"]) => {
          return request<GetPublishedVariablesResponse>(
            `/v1/files/${UrlTransformer.encodePathSegment(fileKey)}/variables/published`,
            [RequestTransformer.setMethod("GET")],
          );
        },
        postVariables: async (
          fileKey: PostVariablesPathParams["file_key"],
          obj: PostVariablesRequestBody,
        ) => {
          return request<PostVariablesResponse>(
            `/v1/files/${UrlTransformer.encodePathSegment(fileKey)}/variables`,
            [RequestTransformer.setMethod("POST"), RequestTransformer.setBody(JSON.stringify(obj))],
          );
        },
        getDevResources: async (
          fileKey: GetDevResourcesPathParams["file_key"],
          options?: GetDevResourcesQueryParams,
        ) => {
          const transformers = [RequestTransformer.setMethod("GET")];
          if (options) {
            transformers.push(UrlTransformer.appendQuery(options));
          }
          return request<GetDevResourcesResponse>(
            `/v1/files/${UrlTransformer.encodePathSegment(fileKey)}/dev_resources`,
            transformers,
          );
        },
        deleteDevResource: async (
          fileKey: DeleteDevResourcePathParams["file_key"],
          devResourceId: DeleteDevResourcePathParams["dev_resource_id"],
        ) => {
          return request<DeleteDevResourceResponse>(
            `/v1/files/${UrlTransformer.encodePathSegment(fileKey)}/dev_resources/${UrlTransformer.encodePathSegment(devResourceId)}`,
            [RequestTransformer.setMethod("DELETE")],
          );
        },
      },
      images: {
        getImages: async (
          fileKey: GetImagesPathParams["file_key"],
          options: GetImagesQueryParams,
        ) => {
          return request<GetImagesResponse>(
            `/v1/images/${UrlTransformer.encodePathSegment(fileKey)}`,
            [RequestTransformer.setMethod("GET"), UrlTransformer.appendQuery(options)],
          );
        },
      },
      teams: {
        postTeam: async (obj: PostTeamRequestBody) => {
          return request<TeamResponse>(`/v1/teams`, [
            RequestTransformer.setMethod("POST"),
            RequestTransformer.setBody(JSON.stringify(obj)),
          ]);
        },
        getTeam: async (teamId: GetTeamPathParams["team_id"]) => {
          return request<TeamResponse>(`/v1/teams/${UrlTransformer.encodePathSegment(teamId)}`, [
            RequestTransformer.setMethod("GET"),
          ]);
        },
        postTeamInvites: async (
          teamId: PostTeamInvitesPathParams["team_id"],
          obj: PostTeamInvitesRequestBody,
        ) => {
          return request<InviteTeamMembersResponse>(
            `/v1/teams/${UrlTransformer.encodePathSegment(teamId)}/invites`,
            [RequestTransformer.setMethod("POST"), RequestTransformer.setBody(JSON.stringify(obj))],
          );
        },
        getTeamProjects: async (teamId: GetTeamProjectsPathParams["team_id"]) => {
          return request<GetTeamProjectsResponse>(
            `/v1/teams/${UrlTransformer.encodePathSegment(teamId)}/projects`,
            [RequestTransformer.setMethod("GET")],
          );
        },
        postTeamFolder: async (
          teamId: PostTeamFolderPathParams["team_id"],
          obj: PostTeamFolderRequestBody,
        ) => {
          return request<CreateFolderResponse>(
            `/v1/teams/${UrlTransformer.encodePathSegment(teamId)}/folders`,
            [RequestTransformer.setMethod("POST"), RequestTransformer.setBody(JSON.stringify(obj))],
          );
        },
        getTeamComponents: async (
          teamId: GetTeamComponentsPathParams["team_id"],
          options?: GetTeamComponentsQueryParams,
        ) => {
          const transformers = [RequestTransformer.setMethod("GET")];
          if (options) {
            transformers.push(UrlTransformer.appendQuery(options));
          }
          return request<GetTeamComponentsResponse>(
            `/v1/teams/${UrlTransformer.encodePathSegment(teamId)}/components`,
            transformers,
          );
        },
        getTeamComponentSets: async (
          teamId: GetTeamComponentSetsPathParams["team_id"],
          options?: GetTeamComponentSetsQueryParams,
        ) => {
          const transformers = [RequestTransformer.setMethod("GET")];
          if (options) {
            transformers.push(UrlTransformer.appendQuery(options));
          }
          return request<GetTeamComponentSetsResponse>(
            `/v1/teams/${UrlTransformer.encodePathSegment(teamId)}/component_sets`,
            transformers,
          );
        },
        getTeamStyles: async (
          teamId: GetTeamStylesPathParams["team_id"],
          options?: GetTeamStylesQueryParams,
        ) => {
          const transformers = [RequestTransformer.setMethod("GET")];
          if (options) {
            transformers.push(UrlTransformer.appendQuery(options));
          }
          return request<GetTeamStylesResponse>(
            `/v1/teams/${UrlTransformer.encodePathSegment(teamId)}/styles`,
            transformers,
          );
        },
      },
      projects: {
        getProjectMeta: async (projectId: GetProjectMetaPathParams["project_id"]) => {
          return request<GetProjectMetaResponse>(
            `/v1/projects/${UrlTransformer.encodePathSegment(projectId)}/meta`,
            [RequestTransformer.setMethod("GET")],
          );
        },
        getProjectFiles: async (
          projectId: GetProjectFilesPathParams["project_id"],
          options?: GetProjectFilesQueryParams,
        ) => {
          const transformers = [RequestTransformer.setMethod("GET")];
          if (options) {
            transformers.push(UrlTransformer.appendQuery(options));
          }
          return request<GetProjectFilesResponse>(
            `/v1/projects/${UrlTransformer.encodePathSegment(projectId)}/files`,
            transformers,
          );
        },
      },
      me: {
        getMe: async () => {
          return request<GetMeResponse>(`/v1/me`, [RequestTransformer.setMethod("GET")]);
        },
      },
      components: {
        getComponent: async (key: GetComponentPathParams["key"]) => {
          return request<GetComponentResponse>(
            `/v1/components/${UrlTransformer.encodePathSegment(key)}`,
            [RequestTransformer.setMethod("GET")],
          );
        },
      },
      component_sets: {
        getComponentSet: async (key: GetComponentSetPathParams["key"]) => {
          return request<GetComponentSetResponse>(
            `/v1/component_sets/${UrlTransformer.encodePathSegment(key)}`,
            [RequestTransformer.setMethod("GET")],
          );
        },
      },
      styles: {
        getStyle: async (key: GetStylePathParams["key"]) => {
          return request<GetStyleResponse>(`/v1/styles/${UrlTransformer.encodePathSegment(key)}`, [
            RequestTransformer.setMethod("GET"),
          ]);
        },
      },
      activity_logs: {
        getActivityLogs: async (options?: GetActivityLogsQueryParams) => {
          const transformers = [RequestTransformer.setMethod("GET")];
          if (options) {
            transformers.push(UrlTransformer.appendQuery(options));
          }
          return request<GetActivityLogsResponse>(`/v1/activity_logs`, transformers);
        },
      },
      developer_logs: {
        getDeveloperLogs: async (obj: GetDeveloperLogsRequestBody) => {
          return request<PostDeveloperLogsResponse>(`/v1/developer_logs`, [
            RequestTransformer.setMethod("POST"),
            RequestTransformer.setBody(JSON.stringify(obj)),
          ]);
        },
      },
      ai_usage: {
        getAiUsageDaily: async (options: GetAiUsageDailyQueryParams) => {
          return request<GetAiUsageDailyResponse>(`/v1/ai_usage/daily`, [
            RequestTransformer.setMethod("GET"),
            UrlTransformer.appendQuery(options),
          ]);
        },
      },
      payments: {
        getPayments: async (options?: GetPaymentsQueryParams) => {
          const transformers = [RequestTransformer.setMethod("GET")];
          if (options) {
            transformers.push(UrlTransformer.appendQuery(options));
          }
          return request<GetPaymentsResponse>(`/v1/payments`, transformers);
        },
      },
      dev_resources: {
        postDevResources: async (obj: PostDevResourcesRequestBody) => {
          return request<PostDevResourcesResponse>(`/v1/dev_resources`, [
            RequestTransformer.setMethod("POST"),
            RequestTransformer.setBody(JSON.stringify(obj)),
          ]);
        },
        putDevResources: async (obj: PutDevResourcesRequestBody) => {
          return request<PutDevResourcesResponse>(`/v1/dev_resources`, [
            RequestTransformer.setMethod("PUT"),
            RequestTransformer.setBody(JSON.stringify(obj)),
          ]);
        },
      },
      analytics: {
        getLibraryAnalyticsComponentActions: async (
          fileKey: GetLibraryAnalyticsComponentActionsPathParams["file_key"],
          options: GetLibraryAnalyticsComponentActionsQueryParams,
        ) => {
          return request<GetLibraryAnalyticsComponentActionsResponse>(
            `/v1/analytics/libraries/${UrlTransformer.encodePathSegment(fileKey)}/component/actions`,
            [RequestTransformer.setMethod("GET"), UrlTransformer.appendQuery(options)],
          );
        },
        getLibraryAnalyticsComponentUsages: async (
          fileKey: GetLibraryAnalyticsComponentUsagesPathParams["file_key"],
          options: GetLibraryAnalyticsComponentUsagesQueryParams,
        ) => {
          return request<GetLibraryAnalyticsComponentUsagesResponse>(
            `/v1/analytics/libraries/${UrlTransformer.encodePathSegment(fileKey)}/component/usages`,
            [RequestTransformer.setMethod("GET"), UrlTransformer.appendQuery(options)],
          );
        },
        getLibraryAnalyticsStyleActions: async (
          fileKey: GetLibraryAnalyticsStyleActionsPathParams["file_key"],
          options: GetLibraryAnalyticsStyleActionsQueryParams,
        ) => {
          return request<GetLibraryAnalyticsStyleActionsResponse>(
            `/v1/analytics/libraries/${UrlTransformer.encodePathSegment(fileKey)}/style/actions`,
            [RequestTransformer.setMethod("GET"), UrlTransformer.appendQuery(options)],
          );
        },
        getLibraryAnalyticsStyleUsages: async (
          fileKey: GetLibraryAnalyticsStyleUsagesPathParams["file_key"],
          options: GetLibraryAnalyticsStyleUsagesQueryParams,
        ) => {
          return request<GetLibraryAnalyticsStyleUsagesResponse>(
            `/v1/analytics/libraries/${UrlTransformer.encodePathSegment(fileKey)}/style/usages`,
            [RequestTransformer.setMethod("GET"), UrlTransformer.appendQuery(options)],
          );
        },
        getLibraryAnalyticsVariableActions: async (
          fileKey: GetLibraryAnalyticsVariableActionsPathParams["file_key"],
          options: GetLibraryAnalyticsVariableActionsQueryParams,
        ) => {
          return request<GetLibraryAnalyticsVariableActionsResponse>(
            `/v1/analytics/libraries/${UrlTransformer.encodePathSegment(fileKey)}/variable/actions`,
            [RequestTransformer.setMethod("GET"), UrlTransformer.appendQuery(options)],
          );
        },
        getLibraryAnalyticsVariableUsages: async (
          fileKey: GetLibraryAnalyticsVariableUsagesPathParams["file_key"],
          options: GetLibraryAnalyticsVariableUsagesQueryParams,
        ) => {
          return request<GetLibraryAnalyticsVariableUsagesResponse>(
            `/v1/analytics/libraries/${UrlTransformer.encodePathSegment(fileKey)}/variable/usages`,
            [RequestTransformer.setMethod("GET"), UrlTransformer.appendQuery(options)],
          );
        },
      },
      oembed: {
        getOEmbed: async (options: GetOEmbedQueryParams) => {
          return request<GetOEmbedResponse>(`/v1/oembed`, [
            RequestTransformer.setMethod("GET"),
            UrlTransformer.appendQuery(options),
          ]);
        },
      },
    },
    v2: {
      teams: {
        getTeamFolders: async (teamId: GetTeamFoldersPathParams["team_id"]) => {
          return request<GetTeamFoldersResponse>(
            `/v2/teams/${UrlTransformer.encodePathSegment(teamId)}/folders`,
            [RequestTransformer.setMethod("GET")],
          );
        },
        getTeamWebhooks: async (teamId: GetTeamWebhooksPathParams["team_id"]) => {
          return request<GetTeamWebhooksResponse>(
            `/v2/teams/${UrlTransformer.encodePathSegment(teamId)}/webhooks`,
            [RequestTransformer.setMethod("GET")],
          );
        },
      },
      folders: {
        getFolderFolders: async (folderId: GetFolderFoldersPathParams["folder_id"]) => {
          return request<GetFolderFoldersResponse>(
            `/v2/folders/${UrlTransformer.encodePathSegment(folderId)}/folders`,
            [RequestTransformer.setMethod("GET")],
          );
        },
        getFolderFiles: async (
          folderId: GetFolderFilesPathParams["folder_id"],
          options?: GetFolderFilesQueryParams,
        ) => {
          const transformers = [RequestTransformer.setMethod("GET")];
          if (options) {
            transformers.push(UrlTransformer.appendQuery(options));
          }
          return request<GetFolderFilesResponse>(
            `/v2/folders/${UrlTransformer.encodePathSegment(folderId)}/files`,
            transformers,
          );
        },
        getFolderMeta: async (folderId: GetFolderMetaPathParams["folder_id"]) => {
          return request<GetFolderMetaResponse>(
            `/v2/folders/${UrlTransformer.encodePathSegment(folderId)}/meta`,
            [RequestTransformer.setMethod("GET")],
          );
        },
      },
      webhooks: {
        getWebhooks: async (options?: GetWebhooksQueryParams) => {
          const transformers = [RequestTransformer.setMethod("GET")];
          if (options) {
            transformers.push(UrlTransformer.appendQuery(options));
          }
          return request<GetWebhooksResponse>(`/v2/webhooks`, transformers);
        },
        postWebhook: async (obj: PostWebhookRequestBody) => {
          return request<PostWebhookResponse>(`/v2/webhooks`, [
            RequestTransformer.setMethod("POST"),
            RequestTransformer.setBody(JSON.stringify(obj)),
          ]);
        },
        getWebhook: async (webhookId: GetWebhookPathParams["webhook_id"]) => {
          return request<GetWebhookResponse>(
            `/v2/webhooks/${UrlTransformer.encodePathSegment(webhookId)}`,
            [RequestTransformer.setMethod("GET")],
          );
        },
        putWebhook: async (
          webhookId: PutWebhookPathParams["webhook_id"],
          obj: PutWebhookRequestBody,
        ) => {
          return request<PutWebhookResponse>(
            `/v2/webhooks/${UrlTransformer.encodePathSegment(webhookId)}`,
            [RequestTransformer.setMethod("PUT"), RequestTransformer.setBody(JSON.stringify(obj))],
          );
        },
        deleteWebhook: async (webhookId: DeleteWebhookPathParams["webhook_id"]) => {
          return request<DeleteWebhookResponse>(
            `/v2/webhooks/${UrlTransformer.encodePathSegment(webhookId)}`,
            [RequestTransformer.setMethod("DELETE")],
          );
        },
        getWebhookRequests: async (webhookId: GetWebhookRequestsPathParams["webhook_id"]) => {
          return request<GetWebhookRequestsResponse>(
            `/v2/webhooks/${UrlTransformer.encodePathSegment(webhookId)}/requests`,
            [RequestTransformer.setMethod("GET")],
          );
        },
      },
    },
  };
};
