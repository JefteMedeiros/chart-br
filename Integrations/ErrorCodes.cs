namespace chart_br.Integrations;

public enum AiswebChartError
{
    EffectiveOnAmendment,
    InvalidSpecies,
    AllParameters,
    AllAerodromeAndTmaCharts,
    PartialNameSearch,
    LocationIndicators,
}

public static class ChartErrorCodes
{
    public static string UnknownError = "Ocorreu um erro desconhecido";
    public static string BadXmlStructure = "Estrutura do XML inválida";
    public const string EmptyResponse = "O AISWEB retornou uma resposta vazia";
    public const string CommunicationError = "Não foi possível comunicar com o AISWEB.";
    public const string RequestTimeout = "O AISWEB demorou demais para responder.";
    public const string UnexpectedResponse = "Resposta inesperada do AISWEB.";
    public const string MissingCharts = "Resposta do AISWEB não contém as cartas de navegação.";
    
    public static IReadOnlyDictionary<string, AiswebChartError> ChartErrors
        = new Dictionary<string, AiswebChartError>
        {
            ["Cartas que entram em vigor na emenda especificada"] =
                AiswebChartError.EffectiveOnAmendment,

            ["Parâmetro 'especie' vazio ou incorreto"] =
                AiswebChartError.InvalidSpecies,

            ["Todos os parâmetros informados"] =
                AiswebChartError.AllParameters,

            ["Todas as Cartas de Aeródromos/TMAs"] =
                AiswebChartError.AllAerodromeAndTmaCharts,

            ["Busca por nome parcial"] =
                AiswebChartError.PartialNameSearch,

            ["Lista de indicativos de localidade"] =
                AiswebChartError.LocationIndicators,
        };
}
