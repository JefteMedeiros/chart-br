namespace chart_br.Integrations.Aisweb.Errors;

public static class ChartErrors
{
    public const string InvalidSpecies = "Parâmetro 'especie' vazio ou incorreto";
    public const string BadXmlStructure = "Estrutura do XML inválida";
    public const string UnexpectedResponse = "Resposta inesperada do AISWEB.";
    public const string MissingCharts = "Resposta do AISWEB não contém as cartas de navegação.";
}
